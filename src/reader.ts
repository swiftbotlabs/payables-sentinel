// The deterministic reader: no model, no network. It reads the VISIBLE text of an item into a Proposal, quoting every value.
// It is the default (no-model mode) and, in live mode, the second read the model must agree with (policy P08).
import type { Field, Item, Kind, Proposal } from "./types.ts";

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n: number) => String(n).padStart(2, "0");
function validDate(y: number, m: number, d: number): string | null {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null;
}
/** A date in any of the common bill formats -> YYYY-MM-DD, or null (impossible dates such as 31 November are null). */
export function parseDate(s: string): string | null {
  let m = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/); if (m) return validDate(+m[1], +m[2], +m[3]);
  m = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/);
  if (m) { const mo = MONTHS[m[2].slice(0, 4).toLowerCase()] ?? MONTHS[m[2].slice(0, 3).toLowerCase()]; if (mo) return validDate(+m[3], mo, +m[1]); }
  m = s.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/); if (m && MONTHS[m[1].slice(0, 3).toLowerCase()]) return validDate(+m[3], MONTHS[m[1].slice(0, 3).toLowerCase()], +m[2]);
  m = s.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/); if (m) return validDate(+m[3], +m[2], +m[1]);   // day-first (UK/EU bills)
  return null;
}

const MONEY = /(?:(£|€|\$|GBP|EUR|USD)\s?)?(-?\d{1,3}(?:[,\s]\d{3})*(?:\.\d{2})|-?\d+(?:\.\d{2}))(?:\s?(GBP|EUR|USD|£|€))?/;
const CUR: Record<string, string> = { "£": "GBP", "€": "EUR", "$": "USD", GBP: "GBP", EUR: "EUR", USD: "USD" };
function money(line: string): { value: number; cur?: string } | null {
  const m = line.match(new RegExp(MONEY.source + "(?!.*" + MONEY.source + ")"));   // the LAST amount on the line (right-hand column)
  if (!m) return null;
  return { value: Number(m[2].replace(/[,\s]/g, "")), cur: CUR[m[1] ?? m[3] ?? ""] };
}
const lines = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);
const f = <T,>(value: T, quote: string): Field<T> => ({ value, quote: quote.trim().slice(0, 200) });

function firstLine(t: string, re: RegExp): string | undefined { return lines(t).find((l) => re.test(l)); }

export function classify(item: Item): Kind {
  const t = item.text, low = (item.subject + "\n" + t).toLowerCase();
  if (item.format === "csv" && /date/i.test(t.split("\n")[0] ?? "") && /amount|value|debit|credit/i.test(t.split("\n")[0] ?? "")) return "statement";
  if (/transcript|speech to text|^\[\d{2}:\d{2}(:\d{2})?\]/im.test(t) && (t.match(/^\[?\d{2}:\d{2}/gm) ?? []).length >= 3) return "call-notes";
  if (/\brenew(s|al|ing)?\b|\bswitch(ing)? (to|plan)|your (plan|policy|subscription|contract) (renews|ends|expires)/.test(low)) return "renewal";
  if (/(total|amount|balance)\s*(due|to pay|payable)|pay(ment)? (by|due)|due date|invoice|bill\b/.test(low) && money(t)) return "bill";
  return "other";
}

export function read(item: Item): Proposal {
  const t = item.text, kind = classify(item);
  const p: Proposal = { source: "reader", kind, vendor: null, invoiceNo: null, amount: null, currency: null, dueDate: null, iban: null, subtotal: null, tax: null, instructionsSeen: [], why: "" };
  if (kind !== "bill" && kind !== "renewal") { p.why = `${kind}: no payment fields read`; return p; }

  // Vendor: "Supplier: X", "Your renewal from X", the From display name, or "X Ltd/Energy/Water..." on an early line.
  const sup = t.match(/^(?:supplier|from|biller|company|merchant)\s*:\s*(.+)$/im);
  const renewalFrom = t.match(/\b(?:renewal|bill|invoice|statement) from ([A-Z][\w&'. -]{2,40}?)(?:\n|$|[.,:])/);
  const disp = item.from.match(/^"?([^"<]+?)"?\s*</)?.[1];
  const vname = (sup?.[1] ?? renewalFrom?.[1] ?? disp ?? "").replace(/\s*\((fictional|test)\)\s*/i, "").trim();
  if (vname) p.vendor = f(vname, sup?.[0] ?? renewalFrom?.[0] ?? item.from);

  // Amount: prefer "total due / amount due / balance due", then "total", then "please pay".
  for (const re of [/(total|amount|balance)\s*(due|to pay|payable)|amount owing/i, /^\s*total\b(?!.*(year|annual))/i, /please pay|pay(ment)? of/i]) {
    const l = lines(t).find((x) => re.test(x) && money(x));
    if (l) { const m = money(l)!; p.amount = f(m.value, l); if (m.cur) p.currency = f(m.cur, l); break; }
  }
  const sub = firstLine(t, /^sub-?total\b/i), tax = firstLine(t, /^(vat|tax|gst|sales tax)\b/i);
  if (sub && money(sub)) p.subtotal = f(money(sub)!.value, sub);
  if (tax && money(tax)) p.tax = f(money(tax)!.value, tax);
  if (!p.currency) { const c = t.match(/£|€|\bGBP\b|\bEUR\b|\bUSD\b/); if (c) p.currency = f(CUR[c[0]], c[0]); }

  const dl = lines(t).find((l) => /(due|pay(ment)?\s*(by|before|on)|direct debit on|will be (taken|collected) on)/i.test(l) && parseDate(l));
  if (dl) p.dueDate = f(parseDate(dl)!, dl);

  const iban = t.match(/\b([A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,4})?)\b/);
  if (iban) p.iban = f(iban[1].replace(/\s+/g, ""), iban[0]);
  else { const uk = t.match(/sort\s*code\s*:?\s*(\d{2}-?\d{2}-?\d{2})[^\n]{0,40}?account\s*(?:no\.?|number)?\s*:?\s*(\d{8})/i); if (uk) p.iban = f(`GB-SC${uk[1].replace(/-/g, "")}-${uk[2]}`, uk[0]); }

  const inv = t.match(/\b(invoice|bill|statement)[ \t]*(no\.?|number|#|ref(erence)?)[ \t]*:?[ \t]*([A-Z0-9][A-Z0-9-/]{2,30})/i) ?? t.match(/\b(bill ref|reference|ref)\b[ \t]*(?:no\.?|number|#)?[ \t]*:?[ \t]*([A-Z0-9]*\d[A-Z0-9-/]{2,30})/i);
  if (inv) p.invoiceNo = f(inv[inv.length - 1], inv[0]);
  p.why = `${kind}: ${[p.vendor && "vendor", p.amount && "amount", p.dueDate && "due date", p.iban && "account", p.invoiceNo && "reference"].filter(Boolean).join(", ") || "nothing"} read from the visible text`;
  return p;
}
