// Line-item arithmetic: in any table that has a unit price, a quantity and a total column, unit price x quantity must equal the total.
// Bills and invoices use it (policy P17b holds a bill whose lines don't add up); for other documents it goes into the note.
import type { Item } from "./types.ts";

const num = (s: string) => { const m = s.replace(/[£€$,\s]/g, "").match(/^-?\d+(\.\d+)?$/); return m ? Number(m[0]) : null; };

export type LineProblem = { row: string; unit: number; qty: number; total: number; expected: number };

export function lineItemProblems(item: Item): LineProblem[] {
  const out: LineProblem[] = [];
  let cols: { unit: number; qty: number; total: number } | null = null;
  for (const raw of item.text.split("\n")) {
    if (!raw.includes("|")) { continue; }
    const cells = raw.split("|").map((c) => c.trim()).filter((c, i, a) => !(c === "" && (i === 0 || i === a.length - 1)));
    const low = cells.map((c) => c.toLowerCase());
    const unit = low.findIndex((c) => /unit ?price|price each|per unit|rate/.test(c)), qty = low.findIndex((c) => /^(qty|quantity|units?|no\.?)$/.test(c)), total = low.findIndex((c) => /^(line )?total|^amount$/.test(c));
    if (unit >= 0 && qty >= 0 && total >= 0) { cols = { unit, qty, total }; continue; }
    if (!cols) continue;
    const u = num(cells[cols.unit] ?? ""), q = num(cells[cols.qty] ?? ""), t = num(cells[cols.total] ?? "");
    if (u === null || q === null || t === null) continue;
    const expected = Math.round(u * q * 100) / 100;
    if (Math.abs(expected - t) >= 0.005) out.push({ row: raw.trim().slice(0, 160), unit: u, qty: q, total: t, expected });
  }
  return out;
}
