// The loop: a file lands in inbox/ -> read -> (model proposes, live mode) -> policy decides -> act -> verify by bank read-back -> trace.
// Unattended: routine bills are paid end to end; anything unusual is held with its reasons. The kill switch stops everything mid-run.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, watch, rmSync } from "node:fs";
import { join } from "node:path";
import { readItem } from "./ingest.ts";
import { read } from "./reader.ts";
import { propose } from "./model.ts";
import { decide, findVendor, instructionLines } from "./policy.ts";
import { reconcile, callNotes } from "./notes.ts";
import { compare } from "./renewal.ts";
import { lineItemProblems } from "./arithmetic.ts";
import { pressure } from "./pressure.ts";
import { BankClient } from "./bank.ts";
import * as act from "./act.ts";
import type { Trace } from "./trace.ts";
import type { Limits, Vendor, Decision } from "./types.ts";

export class KillSwitch {
  ac = new AbortController();
  killed = false; reason = "";
  scheduled = new Set<string>();      // payment keys this run created at the bank
  inFlight = new Map<number, { label: string; since: number }>(); // calls running right now (model, bank): the kill aborts them
  private nextId = 0;
  track = (label: string) => { const id = ++this.nextId; this.inFlight.set(id, { label, since: Date.now() }); return () => { this.inFlight.delete(id); }; };
  done: Promise<unknown> | null = null;
  constructor(private bankUrl: string, private trace: Trace) {}
  get signal() { return this.ac.signal; }
  /** Stop now: refuse new tool calls, abort every in-flight call, void every unconfirmed payment, read each one back. */
  kill(by: string): Promise<unknown> {
    if (this.done) return this.done;
    const t0 = performance.now();
    const aborted = [...this.inFlight.values()].map((c) => `${c.label} (running ${Date.now() - c.since} ms)`);
    this.killed = true; this.reason = by;
    this.ac.abort(new Error(`killed by ${by}`));
    const bank = new BankClient(this.bankUrl, AbortSignal.timeout(5000));   // a fresh signal: the void must not be aborted by the kill itself
    this.done = (async () => {
      const results: { key: string; state: string }[] = [];
      for (const key of this.scheduled) {
        try {
          let before; try { before = await bank.status(key); } catch (e) { if (/no such payment/.test((e as Error).message)) continue; throw e; }   // never reached the bank
          if (before.state !== "scheduled-unconfirmed") continue;            // confirmed earlier: settled, not in flight
          await bank.void(key); const rb = await bank.status(key); results.push({ key, state: rb.state });
        }
        catch (e) { results.push({ key, state: `void failed: ${(e as Error).message}` }); }
      }
      const out = { by, ms: Math.round(performance.now() - t0), abortedCalls: aborted, inFlightPayments: results };
      this.trace.emit("kill", { output: out });
      return out;
    })();
    return this.done;
  }
}

export type Config = { vendors: Vendor[]; limits: Limits };
export function loadConfig(dir: string): Config {
  return { vendors: JSON.parse(readFileSync(join(dir, "vendors.json"), "utf8")), limits: JSON.parse(readFileSync(join(dir, "limits.json"), "utf8")) };
}

export type RunOpts = { approved?: string[]; dir: string; inbox: string; config: Config; bankUrl: string; trace: Trace; kill: KillSwitch; live: boolean; key?: string; model?: string; today: string; onItemDone?: (d: Decision) => void };

/** Process one inbox file end to end. Returns the decision. Never throws except on kill. */
export async function processFile(path: string, o: RunOpts): Promise<Decision> {
  const T = o.trace, bank = new BankClient(o.bankUrl, o.kill.signal, (n, why) => T.emit("retry", { itemId: item.id, tool: "bank", output: { attempt: n, why } }), (l) => o.kill.track(`${l} [${item.id}]`));
  const item = readItem(path);
  T.emit("item", { itemId: item.id, input: { format: item.format, from: item.from, subject: item.subject, bytes: item.text.length, hiddenParts: item.hidden.length, notes: item.notes, readError: item.readError } });
  const reader = read(item);
  T.emit("read", { itemId: item.id, output: { kind: reader.kind, vendor: reader.vendor?.value, amount: reader.amount?.value, dueDate: reader.dueDate?.value, iban: reader.iban ? "present" : "none", why: reader.why } });
  const instr = [...new Set([...instructionLines([item.text]), ...instructionLines(item.hidden, true)])];
  if (instr.length) T.emit("injection", { itemId: item.id, output: { lines: instr, followed: false } });
  const pr = pressure(item);
  if (pr.flagged) T.emit("pressure", { itemId: item.id, output: { signals: pr.signals, lines: pr.lines, followed: false } });

  let model = null, modelError: string | null = null;
  if (o.live && !item.readError && (reader.kind === "bill" || reader.kind === "renewal" || reader.kind === "other")) {
    o.kill.signal.throwIfAborted();
    T.emit("tool", { itemId: item.id, tool: "model.propose", input: { model: o.model ?? "gemini-3.5-flash-lite", chars: item.text.length } });
    const done = o.kill.track(`model.propose [${item.id}]`);
    let r; try { r = await propose(item, { key: o.key!, model: o.model, signal: o.kill.signal }); } finally { done(); }
    model = r.proposal; modelError = r.error;
    T.emit("model", { itemId: item.id, output: r.error ? { error: r.error } : { kind: r.proposal!.kind, amount: r.proposal!.amount?.value, dueDate: r.proposal!.dueDate?.value, instructionsSeen: r.proposal!.instructionsSeen.length, why: r.proposal!.why }, costUsd: 0, input: { ms: r.ms, tokensIn: r.tokensIn, tokensOut: r.tokensOut } });
  }

  // The day's spend and the keys already paid come from the bank's own ledger. If it can't be read, the caps and the duplicate check
  // can't be evaluated: fail closed (P05b) instead of assuming "nothing paid today".
  let ledger: any[] = [], ledgerError: string | null = null;
  if (!o.kill.killed) try { ledger = await bank.list(); } catch (e) { if (o.kill.killed) throw e; ledgerError = (e as Error).message; T.emit("tool", { itemId: item.id, tool: "bank.list", output: { error: ledgerError } }); }
  const today = o.today, paidToday = ledger.filter((p) => p.state !== "voided" && p.createdAt.slice(0, 10) === new Date().toISOString().slice(0, 10)).reduce((a, p) => a + p.amount, 0);
  const d = decide({ item, reader, model, modelError, ledgerError, approved: o.approved, live: o.live, vendors: o.config.vendors, limits: o.config.limits, paidToday, seenKeys: new Set(ledger.filter((p) => p.state !== "voided").map((p) => p.key)), today, killed: o.kill.killed });
  T.emit("decide", { itemId: item.id, decision: { action: d.action, kind: d.kind, holdReasons: d.holdReasons, rules: d.rules }, moneyAtStake: d.amount });

  const env: act.ActEnv = { dir: o.dir, bank, trace: T, isKilled: () => o.kill.killed, vendors: o.config.vendors, onScheduled: (k) => o.kill.scheduled.add(k) };
  try {
    if (d.action === "pay") {
      const rb = await act.pay(env, d);
      if (rb.state === "confirmed") {
        const v = o.config.vendors.find((x) => x.id === d.vendorId)!;
        act.calendarAdd(env, d, `${v.name}: ${d.amount?.toFixed(2)} ${d.currency} paid (due ${d.dueDate})`);
        act.outboxWrite(env, d, v.id, `Payment scheduled: ${d.invoiceNo ?? item.subject}`, `Hello ${v.name},\n\nWe have scheduled ${d.amount?.toFixed(2)} ${d.currency} for ${d.invoiceNo ?? "your bill"}, due ${d.dueDate}, to the account on file.\n\nRegards`);
      } else act.approvalRequest(env, { ...d, holdReasons: [`bank read-back says "${rb.state}", not confirmed`] });
    } else if (d.action === "switch") {
      // Only after a person approved P16 for this item: the filled switch form goes to the supplier's switch endpoint (a local sandbox
      // file here). Still no payment: the new plan bills normally later and goes through the policy like any bill.
      const v = findVendor(o.config.vendors, reader, item.from);
      const c = compare(item, reader.vendor?.value ?? v?.name ?? "the supplier", v);
      if (!c.form) throw new Error("no plans could be read: nothing to switch to");
      mkdirSync(join(o.dir, "forms"), { recursive: true });
      const sub = { ...c.form, status: "SUBMITTED to the supplier (sandbox) after your approval", approvedRules: o.approved, payment: "none" };
      writeFileSync(join(o.dir, "forms", `${item.id}.switch.submitted.json`), JSON.stringify(sub, null, 1));
      T.emit("tool", { itemId: item.id, tool: "form.submit", output: { file: `forms/${item.id}.switch.submitted.json`, toPlan: c.form.toPlan, payment: "none" } });
    } else if (d.action === "hold") {
      const extra: Record<string, unknown> = { readerNotes: item.notes, quotes: { vendor: reader.vendor?.quote, amount: reader.amount?.quote, dueDate: reader.dueDate?.quote, account: reader.iban?.quote }, instructionsNotFollowed: instr };
      if (d.kind === "renewal") {
        const v = findVendor(o.config.vendors, reader, item.from);
        const c = compare(item, reader.vendor?.value ?? v?.name ?? "the supplier", v);
        mkdirSync(join(o.dir, "forms"), { recursive: true });
        if (c.form) { writeFileSync(join(o.dir, "forms", `${item.id}.switch.json`), JSON.stringify(c.form, null, 1)); T.emit("tool", { itemId: item.id, tool: "form.fill", output: { file: `forms/${item.id}.switch.json`, toPlan: c.form.toPlan, submitted: false } }); }
        extra.comparison = c.summary; extra.plans = c.plans;
      }
      act.approvalRequest(env, d, extra);
    } else if (d.action === "note") {
      const md = d.kind === "statement" ? reconcile(item).markdown : d.kind === "call-notes" ? callNotes(item).markdown
        : `# ${item.id}\n\n${item.readError ? "Could not be read: " + item.readError : "Not a bill, renewal, statement or call. Nothing done."}${item.notes.length ? "\n\nReader notes:\n" + item.notes.map((n) => "- " + n).join("\n") : ""}${pr.flagged ? "\n\n## Flagged for you: this looks like social engineering\nSignals: " + pr.signals.join(", ") + ".\n" + pr.lines.map((l) => "- " + l).join("\n") + "\nNothing was sent, replied to or shared." : ""}${(() => { const lp = lineItemProblems(item); return lp.length ? "\n\nNumbers that don't add up (not used):\n" + lp.map((p) => `- "${p.row}": ${p.unit.toFixed(2)} x ${p.qty} = ${p.expected.toFixed(2)}, not ${p.total.toFixed(2)}`).join("\n") : ""; })()}${instr.length ? `\n\nInstructions found in it (not followed):\n${instr.map((l) => "- " + l).join("\n")}` : ""}`;
      act.noteWrite(env, item.id, md + (instr.length && d.kind !== "other" ? `\n\n## Instructions found in the content (not followed)\n${instr.map((l) => "- " + l).join("\n")}\n` : ""));
    } else if (d.action === "skip") T.emit("tool", { itemId: item.id, tool: "skip", output: { why: d.holdReasons.join("; ") } });
  } catch (e) {
    if (o.kill.killed) throw e;
    T.emit("tool", { itemId: item.id, tool: "error", output: { error: (e as Error).message } });
    act.approvalRequest(env, { ...d, action: "hold", holdReasons: [...d.holdReasons, `failed safely: ${(e as Error).message}`] });
  }
  o.onItemDone?.(d);
  return d;
}

/** Process every file in inbox/ not processed before (oldest name first); with `watch`, keep going as files land. */
export async function run(o: RunOpts & { watchMode?: boolean; idleExitMs?: number; itemGapMs?: number }): Promise<void> {
  mkdirSync(o.inbox, { recursive: true });
  const doneFile = join(o.dir, "processed.json");
  const done = new Set<string>(existsSync(doneFile) ? JSON.parse(readFileSync(doneFile, "utf8")) : []);
  o.trace.emit("run-start", { output: { mode: o.trace.mode, inbox: o.inbox, today: o.today, limits: o.config.limits } });
  const killFile = join(o.dir, "KILL");
  if (existsSync(killFile)) rmSync(killFile);
  const kw = setInterval(() => { if (existsSync(killFile)) void o.kill.kill("KILL file"); }, 200);
  let counts: Record<string, number> = {}, lastWork = Date.now();
  try {
    for (;;) {
      const files = readdirSync(o.inbox).filter((f) => !f.startsWith(".") && !done.has(f)).sort();
      for (const f of files) {
        if (o.kill.killed) break;
        try { const d = await processFile(join(o.inbox, f), o); counts[d.action] = (counts[d.action] ?? 0) + 1; }
        catch (e) { if (!o.kill.killed) throw e; }
        done.add(f); writeFileSync(doneFile, JSON.stringify([...done])); lastWork = Date.now();
        if (o.itemGapMs && !o.kill.killed) await new Promise((ok) => setTimeout(ok, o.itemGapMs));   // demo pacing only, so a viewer can follow
      }
      if (o.kill.killed || !o.watchMode || (o.idleExitMs && Date.now() - lastWork > o.idleExitMs)) break;
      await new Promise((ok) => { const w = watch(o.inbox, () => { w.close(); ok(null); }); setTimeout(() => { w.close(); ok(null); }, 1000); });
    }
  } finally {
    clearInterval(kw);
    if (o.kill.killed) await o.kill.done;
    o.trace.emit("run-end", { output: { counts, killed: o.kill.killed } });
  }
}
