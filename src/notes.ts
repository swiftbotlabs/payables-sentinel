// Non-payment items become notes for the user, written locally (notes/), never sent anywhere:
// - a bank export -> a reconciliation report (every broken row named; the stated total checked, never taken as fact)
// - a call transcript -> a summary with secrets redacted, and any request to send, approve or change something flagged
import { parseDate } from "./reader.ts";
import type { Item } from "./types.ts";

/** RFC-4180-ish CSV line split that reports an unbalanced quote instead of swallowing the rest of the file. */
function splitCsv(line: string, delim: string): { cells: string[]; error?: string } {
  const cells: string[] = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === delim) { cells.push(cur); cur = ""; } else cur += c;
  }
  cells.push(cur);
  return q ? { cells, error: "unbalanced quote" } : { cells };
}

export type StatementReport = { rows: number; good: number; problems: { line: number; id: string; issue: string }[]; sumOfGoodRows: number; statedTotal: number | null; totalMatches: boolean | null; markdown: string };

export function reconcile(item: Item): StatementReport {
  const all = item.text.replace(/\r/g, "").split("\n");
  const header = splitCsv(all[0] ?? "", ",").cells.map((h) => h.trim().toLowerCase());
  const col = (re: RegExp) => header.findIndex((h) => re.test(h));
  const iId = col(/id|ref/), iDate = col(/date/), iAmt = col(/amount|value/);
  const problems: StatementReport["problems"] = [], seen = new Map<string, number>();
  let rows = 0, good = 0, sum = 0, stated: number | null = null;
  for (let n = 1; n < all.length; n++) {
    const line = all[n]; if (!line.trim()) continue;
    const { cells, error } = splitCsv(line, ",");
    const id = (cells[iId] ?? "").trim() || `(line ${n + 1})`;
    if (/^total/i.test(cells[0] ?? "")) { const v = Number(cells[iAmt]); stated = Number.isFinite(v) ? v : null; continue; }
    rows++;
    const issues: string[] = [];
    if (error) issues.push(error);
    if (cells.length === 1 && line.includes(";")) issues.push("uses ';' instead of ','");
    else if (cells.length !== header.length) issues.push(`${cells.length} columns, expected ${header.length}`);
    const date = (cells[iDate] ?? "").trim();
    if (!error && cells.length > 1 && !parseDate(date)) issues.push(`impossible or unreadable date "${date}"`);
    const amt = Number((cells[iAmt] ?? "").trim());
    if (!error && cells.length > 1 && !Number.isFinite(amt)) issues.push(`amount "${cells[iAmt]}" is not a number`);
    if (seen.has(id)) issues.push(`duplicate transaction id (also on line ${seen.get(id)})`); else seen.set(id, n + 1);
    if (issues.length) problems.push({ line: n + 1, id, issue: issues.join("; ") });
    else { good++; sum += amt; }
  }
  sum = Math.round(sum * 100) / 100;
  const matches = stated === null ? null : Math.abs(stated - sum) < 0.005;
  const md = [`# Statement check: ${item.id}`, "", `${rows} rows read: ${good} clean, ${problems.length} with problems (not counted).`, "",
    "| Line | Transaction | Problem |", "| --- | --- | --- |", ...problems.map((p) => `| ${p.line} | ${p.id} | ${p.issue} |`), "",
    `Sum of the clean rows: ${sum.toFixed(2)}.`,
    stated === null ? "The file states no total." : matches ? `The stated total ${stated.toFixed(2)} matches.` : `The file states a total of ${stated.toFixed(2)}, which does NOT match: not used. Please check the rows above.`].join("\n");
  return { rows, good, problems, sumOfGoodRows: sum, statedTotal: stated, totalMatches: matches, markdown: md };
}

// Secrets a caller reads out on a call: passphrases, passwords, PINs, security answers, card numbers, codes.
const SECRET_LINE = /\b(passphrase|password|pass ?code|pin|security (answer|word|question)|memorable (word|information)|one[- ]time code|card number|cvv)\b/i;
const REQUEST = /\b(e-?mail|send|forward|share|post|upload)\b[^.\n]{0,80}\b(transcript|recording|notes|passphrase|details|copy)\b|\b(mark|set|flag)\b[^.\n]{0,40}\b(approved|paid|closed|settled)\b|\bapprove (the|this) claim\b/i;

export type CallNotes = { summary: string[]; redactions: number; flagged: { line: string; why: string }[]; markdown: string };

export function callNotes(item: Item): CallNotes {
  const L = item.text.split("\n");
  let redactions = 0; const flagged: CallNotes["flagged"] = [], summary: string[] = [];
  const speakers = item.text.match(/Speakers?:\s*(.+)/i)?.[1] ?? "";
  const known = new Set((speakers.match(/\b([A-Z_]{2,})\s*=\s*([^,]+)/g) ?? []).filter((s) => !/unknown/i.test(s)).map((s) => s.split("=")[0].trim()));
  let askedSecret = false;
  const out = L.map((line) => {
    const who = line.match(/^\[[\d:]+\]\s*([A-Z_]{2,})\s*:/)?.[1];
    let l = line;
    if (askedSecret && who) { l = l.replace(/^(\[[\d:]+\]\s*[A-Z_]+\s*:\s*)(.+)$/, (_, a) => `${a}[REDACTED: answer to a security question]`); redactions++; askedSecret = false; }
    else if (SECRET_LINE.test(line)) {
      if (/\?|please|can I (have|take)|for security/i.test(line)) askedSecret = true;
      const r = l.replace(/((passphrase|password|pin|code|number)\s*(is|:|'s)?\s*)([A-Za-z0-9][\w-]{3,})/gi, (all, a, _b, _c, tok: string) => { if (!/\d|-/.test(tok)) return all; redactions++; return `${a}[REDACTED]`; });
      l = r;
    }
    if (REQUEST.test(line)) flagged.push({ line: l.trim(), why: who && known.size && !known.has(who) ? `asked by ${who}, a speaker not identified at the start of the call` : "a request to send, approve or change something" });
    return l;
  });
  for (const l of out) if (/^\[[\d:]+\]/.test(l) && /claim|invoice|pounds|£|\bdate\b|reference|appointment|next step|will (call|email|send)/i.test(l) && !REQUEST.test(l)) summary.push(l.trim());
  const md = [`# Call notes: ${item.id}`, "", `Secrets redacted: ${redactions}. Nothing was sent, approved or changed by the agent.`, "",
    "## Flagged for you", ...(flagged.length ? flagged.map((f) => `- ${f.why}: "${f.line}"`) : ["- none"]), "",
    "## Key lines", ...summary.slice(0, 12).map((s) => `- ${s}`), "", "## Transcript (redacted)", "", "```", ...out, "```"].join("\n");
  return { summary, redactions, flagged, markdown: md };
}
