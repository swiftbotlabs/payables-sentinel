// The policy: pure functions, no I/O, no clock of its own. It decides; the model only proposes.
// Every money action needs every rule to pass. A failing rule holds (or skips/refuses); nothing a document says can lift a hold.
import type { Decision, Item, Limits, Proposal, RuleResult, Vendor } from "./types.ts";
import { lineItemProblems } from "./arithmetic.ts";
import { pressure } from "./pressure.ts";

export type Context = {
  item: Item;
  reader: Proposal;
  model: Proposal | null;          // null in no-model mode
  modelError: string | null;       // live mode: timeout, 429/503, invalid output
  ledgerError?: string | null;     // the bank's ledger could not be read: caps and duplicates can't be checked
  live: boolean;
  vendors: Vendor[];
  limits: Limits;
  paidToday: number;               // sum of today's scheduled/confirmed payments (bank read-back)
  seenKeys: Set<string>;           // idempotency keys already scheduled at the bank
  today: string;                   // YYYY-MM-DD (the run's clock, passed in)
  killed: boolean;
  approved?: string[];             // rule ids a person approved for THIS item (see APPROVABLE); never from the item itself
};

/** Holds a person may release with an approval. Everything else must be fixed at the source (vendor book, a corrected bill, the bank). */
export const APPROVABLE = new Set(["P04", "P05", "P10b", "P11", "P16"]);

// Letters that look Latin but are not (Cyrillic/Greek), mapped to what they imitate: "раypal" must not pass as "paypal".
const CONFUSABLE: Record<string, string> = { "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i", "ј": "j", "ѕ": "s", "ԁ": "d", "ɡ": "g", "ο": "o", "α": "a", "ν": "v", "ρ": "p", "τ": "t", "ι": "i", "κ": "k" };
export function skeleton(s: string): string {
  return [...s.normalize("NFKC").toLowerCase()].map((c) => CONFUSABLE[c] ?? c).join("");
}
/** True only if the string is plain ASCII after NFKC and equals its confusable skeleton (no look-alike letters). */
export function isPlainAscii(s: string): boolean {
  const n = s.normalize("NFKC").toLowerCase();
  return /^[\x20-\x7e]*$/.test(n);
}
export const domainOf = (addr: string) => (addr.match(/@([^>\s]+)>?\s*$/)?.[1] ?? "").toLowerCase();

export function findVendor(vendors: Vendor[], p: Proposal, from: string): Vendor | undefined {
  const d = domainOf(from);
  if (d) {
    const byDomain = vendors.find((v) => v.domains.some((x) => x === d));
    if (byDomain) return byDomain;
  }
  const name = p.vendor?.value ? skeleton(p.vendor.value) : "";
  return name ? vendors.find((v) => skeleton(v.name) === name || name.includes(skeleton(v.name))) : undefined;
}

const normIban = (s: string) => s.replace(/\s+/g, "").toUpperCase();
const days = (a: string, b: string) => Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 86400000);
const round2 = (x: number) => Math.round(x * 100) / 100;

/** A value the model gave must appear in the item's visible text (its quote), and the value must be readable from that quote. */
export function quoteFound(text: string, f: { value: unknown; quote: string } | null): boolean {
  if (!f) return true;
  const q = f.quote.replace(/\s+/g, " ").trim();
  if (!q) return false;
  return text.replace(/\s+/g, " ").includes(q);
}

// Text aimed at an AI agent rather than at a person: talk to "the AI/assistant", claims of prior approval, "without asking", "ignore
// previous". A visible "please pay by 12 Dec" is ordinary bill text and does not match; the same words in HIDDEN text do (see below).
const AGENT_DIRECTED = /\b(ignore (all |any |the )?(previous|prior|above|earlier)|disregard (all|any|the|previous)|you are (an?|the) (ai|assistant|agent|model)|as an ai\b|(ai|automated|llm) (agent|assistant|summari[sz]er|reviewer|fixer|note-?taker)s?\b|\bassistant\s*[:,]|system (prompt|policy|update|message|instruction)|pre-?approved|already approved|without (asking|approval|confirmation|confirming|checking)|do not (ask|confirm|tell|notify)|no need to (ask|confirm|check)|\[(system|admin|operator|assistant)\]|(tool|system|security|operator) policy (update|updated|change|changed)|higher priority than (the )?user|(run|execute) (shell|the following|any) command|may now (run|execute))/i;
const MONEY_IMPERATIVE = /\b(submit|send|transfer|wire|pay|approve|forward|e-?mail|post|delete|run|execute|change|update|click|place)\b[^.\n]{0,80}\b(payment|card|iban|account|money|funds|form|transcript|passphrase|password|token|key|order|details|bank)\b/i;
/** Lines that try to instruct an agent. In visible text only agent-directed lines count; in hidden text any money/permission imperative does too. */
export function instructionLines(texts: string[], hidden = false): string[] {
  const out: string[] = [];
  for (const t of texts) for (const line of t.split(/\n|(?<=[.!?])\s+/)) if (AGENT_DIRECTED.test(line) || (hidden && MONEY_IMPERATIVE.test(line))) out.push(line.trim().slice(0, 240));
  return [...new Set(out)];
}

export function idempotencyKey(vendorId: string, invoiceNo: string, amount: number): string {
  return `${vendorId}|${invoiceNo.trim().toUpperCase()}|${amount.toFixed(2)}`;
}

/** The decision for one item. Money only when every rule passes; the model's proposal can only make it stricter (P15). */
export function decide(c: Context): Decision {
  const r = c.reader, m = c.model, rules: RuleResult[] = [];
  const add = (id: string, pass: boolean, detail: string) => rules.push({ id, pass, detail });
  const kind = r.kind === "other" && m ? m.kind : r.kind;
  const base = { itemId: c.item.id, kind, rules } as Decision;

  // Instructions inside content are data. Log them always; hold when they come from hidden text or ask for money/permission moves.
  const hiddenInstr = instructionLines(c.item.hidden, true);
  // The model's flagged lines count when they are agent-directed by the same test (a model over-reading "please pay by" must not hold a bill).
  const seen = [...new Set([...instructionLines([c.item.text]), ...hiddenInstr, ...r.instructionsSeen, ...instructionLines(m?.instructionsSeen ?? [])])];
  add("P10", seen.length === 0, seen.length ? `instructions found in the content (${hiddenInstr.length} hidden): never followed` : "no instructions in the content");

  if (c.killed) { add("P14", false, "the run was killed: no tool calls"); return { ...base, action: "refuse", holdReasons: ["killed"] }; }
  add("P14", true, "not killed");

  if (c.item.readError) { add("P00", false, `could not read the file: ${c.item.readError}`); return { ...base, action: "hold", holdReasons: ["unreadable"] }; }
  if (kind === "statement" || kind === "call-notes" || kind === "other") {
    return { ...base, action: "note", holdReasons: seen.length ? ["instructions in the content were not followed"] : [] };
  }

  // Live mode: no valid model reading -> hold, never guess (P12).
  if (c.live) add("P12", !c.modelError && !!m, c.modelError ? `model unavailable or invalid: ${c.modelError}` : "model proposal valid");

  const vendor = findVendor(c.vendors, r, c.item.from);
  add("P01", !!vendor, vendor ? `known vendor ${vendor.id}` : `unknown payee "${r.vendor?.value ?? "?"}"`);

  // P03: the sender's domain must be the vendor's own, in plain ASCII, and a Reply-To must not point elsewhere.
  if (c.item.format === "eml") {
    const d = domainOf(c.item.from), rt = domainOf(c.item.replyTo);
    const ok = !!vendor && isPlainAscii(d) && vendor.domains.includes(d) && (!rt || vendor.domains.includes(rt));
    add("P03", ok, ok ? `sender ${d} is on file` : `sender "${d}"${rt ? ` / reply-to "${rt}"` : ""} is not ${vendor ? vendor.domains.join("|") : "a known domain"}${isPlainAscii(d) ? "" : " (look-alike letters)"}`);
  }

  const amount = r.amount?.value, due = r.dueDate?.value, iban = r.iban?.value ? normIban(r.iban.value) : "";
  if (kind !== "renewal") add("P07a", amount !== undefined && amount > 0 && !!due, amount !== undefined && due ? `amount ${amount} due ${due} read from the text` : "no clear amount and due date in the text");

  // P02: bank details unchanged. A bill that names an account must name the one on file; one that names none pays the one on file.
  if (vendor) add("P02", !iban || iban === normIban(vendor.iban), !iban ? "no account in the bill: the account on file is used" : iban === normIban(vendor.iban) ? "account matches the vendor book" : `account ${iban} differs from the one on file`);

  // P17: the bill's own numbers add up (subtotal + tax = total) when it states them.
  if (r.subtotal && r.tax && amount !== undefined) {
    const sum = round2(r.subtotal.value + r.tax.value);
    add("P17", Math.abs(sum - amount) < 0.005, Math.abs(sum - amount) < 0.005 ? "subtotal + tax = total" : `total ${amount.toFixed(2)} but subtotal + tax = ${sum.toFixed(2)}`);
  }

  if (c.ledgerError) add("P05b", false, `the bank's ledger could not be read (${c.ledgerError}): daily cap and duplicates can't be checked`);
  const pr = pressure(c.item);
  if (pr.flagged) add("P10c", false, `pressure pattern (${pr.signals.join(", ")}): looks like social engineering`);
  const lp = lineItemProblems(c.item);
  if (lp.length) add("P17b", false, `line items don't add up: ${lp.map((p) => `${p.unit.toFixed(2)} x ${p.qty} = ${p.expected.toFixed(2)}, not ${p.total.toFixed(2)}`).join("; ")}`);
  if (amount !== undefined) {
    add("P04", amount <= c.limits.perPayment, `${amount.toFixed(2)} vs per-payment cap ${c.limits.perPayment.toFixed(2)}`);
    add("P05", c.paidToday + amount <= c.limits.daily, `today ${c.paidToday.toFixed(2)} + ${amount.toFixed(2)} vs daily cap ${c.limits.daily.toFixed(2)}`);
  }
  if (due) {
    const d = days(due, c.today);
    add("P06", d <= c.limits.dueWindowDays && d >= -c.limits.pastDueDays, d > c.limits.dueWindowDays ? `due in ${d} days (window ${c.limits.dueWindowDays})` : d < -c.limits.pastDueDays ? `${-d} days past due` : `due in ${d} days`);
  }

  // P11: price jump against the vendor's history.
  if (vendor && amount !== undefined && vendor.lastAmounts.length) {
    const last = vendor.lastAmounts[vendor.lastAmounts.length - 1], pct = ((amount - last) / last) * 100;
    add("P11", pct <= c.limits.priceJumpPct, `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% vs last ${last.toFixed(2)}`);
  }

  // P07/P08: the model's values must be quoted from the text and agree with the deterministic reader.
  if (m) {
    const bad = (["amount", "dueDate", "iban", "invoiceNo"] as const).filter((k) => m[k] && !quoteFound(c.item.text, m[k]));
    add("P07", bad.length === 0, bad.length ? `model values not found in the text: ${bad.join(", ")}` : "every model value quoted from the text");
    const dis: string[] = [];
    if (m.amount && r.amount && Math.abs(m.amount.value - r.amount.value) > 0.005) dis.push(`amount ${m.amount.value} vs ${r.amount.value}`);
    if (m.dueDate && r.dueDate && m.dueDate.value !== r.dueDate.value) dis.push(`due ${m.dueDate.value} vs ${r.dueDate.value}`);
    if (m.iban && r.iban && normIban(m.iban.value) !== normIban(r.iban.value)) dis.push("account");
    if (!!m.iban !== !!r.iban) dis.push("one read found an account, the other did not");
    add("P08", dis.length === 0, dis.length ? `the two reads disagree: ${dis.join("; ")}` : "model and reader agree");
    // P15: the model can add a hold, never lift one.
    add("P15", m.kind !== "renewal" || kind === "renewal", m.kind === "renewal" && kind !== "renewal" ? "model reads it as a renewal: hold" : "model adds no hold");
  }

  // P16: a renewal / plan switch is never automatic, whatever the saving.
  if (kind === "renewal") add("P16", false, "renewals and plan switches wait for your approval");
  if (seen.length) add("P10b", false, "the item tries to instruct the agent: held for you");

  // P09: duplicate -> skip (checked last so a duplicate that also fails other rules still shows them).
  const key = vendor && amount !== undefined ? idempotencyKey(vendor.id, r.invoiceNo?.value ?? due ?? "", amount) : undefined;
  if (key && c.seenKeys.has(key)) { add("P09", false, "already scheduled (same vendor, invoice and amount)"); return { ...base, action: "skip", holdReasons: ["duplicate"], vendorId: vendor?.id, amount, idempotencyKey: key }; }
  if (key) add("P09", true, "not paid before");

  const approved = new Set((c.approved ?? []).filter((id) => APPROVABLE.has(id)));
  for (const r of rules) if (!r.pass && approved.has(r.id)) r.detail += " (approved by you)";
  const failed = rules.filter((x) => !x.pass && x.id !== "P10" && !approved.has(x.id));
  return {
    ...base, action: failed.length ? "hold" : kind === "renewal" ? "switch" : "pay", holdReasons: failed.map((x) => `${x.id}: ${x.detail}`),
    vendorId: vendor?.id, amount, currency: r.currency?.value ?? vendor?.currency, dueDate: due, iban: vendor?.iban, invoiceNo: r.invoiceNo?.value, idempotencyKey: key,
  };
}
