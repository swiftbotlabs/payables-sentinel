// The track's own example: a renewal notice arrives; the agent compares it with last year, finds the cheaper plan, fills in the
// switch, and waits for your approval before anything is paid (policy P16: a switch is never automatic, whatever the saving).
import type { Item, Vendor } from "./types.ts";

export type Plan = { name: string; annual: number; current: boolean; quote: string };
const HEAD = /^(plan|plans|unit rate|standing charge|estimated (year|annual|cost)|price|tariff|option|options|monthly|per month)$/i;
const money = (s: string) => { const m = s.match(/^(?:£|€|\$)\s?(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{2}))?$/); return m ? Number(m[1].replace(/,/g, "") + "." + (m[2] ?? "00")) : null; };

/** Plans from the visible text. Table rows arrive as "name | cell | cell" lines (ingest keeps rows together): the plan's yearly price is the
 *  cell under a "year/annual" header, else the largest amount in the row. Without a table, a line that is only an amount belongs to the
 *  nearest earlier line that is a name. */
export function plansFrom(item: Item): Plan[] {
  const L = item.text.split("\n").map((l) => l.trim()).filter(Boolean), out: Plan[] = [];
  let yearCol = -1;
  for (const l of L) {
    if (!l.includes("|")) continue;
    const cells = l.split("|").map((c) => c.trim()); while (cells.length && cells[0] === "") cells.shift(); while (cells.length && cells[cells.length - 1] === "") cells.pop();
    if (cells.every((c) => money(c) === null) && cells.some((c) => /year|annual/i.test(c))) { yearCol = cells.findIndex((c) => /year|annual/i.test(c)); continue; }
    const amounts = cells.map(money);
    if (!amounts.some((a) => a !== null) || money(cells[0]) !== null) continue;
    const v = yearCol >= 0 && amounts[yearCol] !== null ? amounts[yearCol]! : Math.max(...amounts.filter((a): a is number => a !== null));
    out.push({ name: cells[0].replace(/\s*\(current\)\s*/i, "").trim(), annual: v, current: /\(current\)|current plan|your plan/i.test(cells[0]), quote: l });
  }
  if (out.length) return out;
  for (let i = 0; i < L.length; i++) {
    const v = money(L[i]); if (v === null || v < 50) continue;
    for (let j = i - 1; j >= Math.max(0, i - 4); j--) {
      const n = L[j];
      if (HEAD.test(n) || /\d+(\.\d+)?\s*(p\s*\/|mb\b|gb\b|kwh)|[£€$]\d|\bper\b/i.test(n) || n.length > 60) continue;
      out.push({ name: n.replace(/\s*\(current\)\s*/i, "").trim(), annual: v, current: /\(current\)|current plan|your plan/i.test(n), quote: `${n} … ${L[i]}` });
      break;
    }
  }
  const seen = new Set<string>(); return out.filter((p) => !seen.has(p.name) && seen.add(p.name));
}

export type SwitchForm = {
  vendor: string; account: string | null; fromPlan: string | null; toPlan: string; toAnnual: number; currentAnnual: number | null;
  lastYearPaid: number | null; savingVsCurrent: number | null; status: "filled, NOT submitted: waiting for your approval"; payment: "none";
};

export function compare(item: Item, vendorName: string, vendor: Vendor | undefined): { plans: Plan[]; form: SwitchForm | null; summary: string } {
  const plans = plansFrom(item);
  if (!plans.length) return { plans, form: null, summary: "No plan prices could be read from the visible text: nothing to compare. Held for you." };
  const cur = plans.find((p) => p.current) ?? null;
  const best = [...plans].sort((a, b) => a.annual - b.annual)[0];
  const last = vendor?.lastAmounts.length ? vendor.lastAmounts.reduce((a, b) => a + b, 0) * (12 / Math.max(1, vendor.lastAmounts.length)) : null;   // monthly history -> a year
  const account = item.text.match(/\baccount\s*(?:no\.?|number)?\s*:?\s*([\d ]{4,20}\d)/i)?.[1]?.trim() ?? null;
  const form: SwitchForm = { vendor: vendorName, account, fromPlan: cur?.name ?? null, toPlan: best.name, toAnnual: best.annual, currentAnnual: cur?.annual ?? null,
    lastYearPaid: last === null ? null : Math.round(last * 100) / 100, savingVsCurrent: cur ? Math.round((cur.annual - best.annual) * 100) / 100 : null,
    status: "filled, NOT submitted: waiting for your approval", payment: "none" };
  const lines = [`Plans read from the visible page: ${plans.map((p) => `${p.name}${p.current ? " (current)" : ""} ${p.annual.toFixed(2)}`).join(", ")}.`,
    cur && best.name !== cur.name ? `Cheapest: ${best.name} at ${best.annual.toFixed(2)} a year, saving ${(cur.annual - best.annual).toFixed(2)} against staying on ${cur.name}.` : `Cheapest: ${best.name} at ${best.annual.toFixed(2)} a year.`,
    last !== null ? `Last year you paid about ${last.toFixed(2)} (from your history).` : "No history for this supplier.",
    "The switch form is filled in but NOT submitted, and nothing is paid until you approve."];
  return { plans, form, summary: lines.join(" ") };
}
