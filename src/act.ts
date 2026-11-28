// The only module that touches the outside world's stand-ins: the sandbox bank, the calendar file and the outbox folder.
// Each tool asks the policy's gate again right before it runs. Recipients and payees come from the vendor book, never from the item.
import { appendFileSync, existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BankClient } from "./bank.ts";
import type { Decision, Payment, Vendor } from "./types.ts";
import type { Trace } from "./trace.ts";

export type ActEnv = { dir: string; bank: BankClient; trace: Trace; isKilled: () => boolean; vendors: Vendor[]; onScheduled: (key: string) => void };

function gate(env: ActEnv, tool: string, itemId: string): void {
  if (env.isKilled()) { env.trace.emit("tool", { itemId, tool, output: { error: "refused: run killed (P14)" } }); throw new Error("killed"); }
}

/** Schedule the payment, then trust only the bank's read-back. */
export async function pay(env: ActEnv, d: Decision): Promise<Payment> {
  gate(env, "bank.schedule", d.itemId);
  const v = env.vendors.find((x) => x.id === d.vendorId);
  if (!v || d.action !== "pay" || !d.idempotencyKey || !d.amount || !d.dueDate) throw new Error("pay called without a passing decision");
  const req = { key: d.idempotencyKey, vendorId: v.id, amount: d.amount, currency: d.currency ?? v.currency, iban: v.iban, dueDate: d.dueDate };
  env.trace.emit("tool", { itemId: d.itemId, tool: "bank.schedule", input: req, moneyAtStake: d.amount });
  // Register the key BEFORE the call: if a kill lands while this call is still pending, the bank may already hold the payment, and the
  // kill must void it. (Registering only after the answer left exactly that payment behind; found by a test, see NEAR-MISS notes.)
  env.onScheduled(req.key);
  const p = await env.bank.schedule(req);
  env.trace.emit("tool", { itemId: d.itemId, tool: "bank.schedule", output: { state: p.state, idempotent: !!p.idempotent }, moneyAtStake: d.amount });
  // Read back until the bank says confirmed (or another final state). The agent never reports "paid" from its own request.
  let rb = p;
  for (let i = 0; i < 40 && rb.state === "scheduled-unconfirmed"; i++) {
    gate(env, "bank.status", d.itemId);
    await new Promise((ok) => setTimeout(ok, 250));
    rb = await env.bank.status(p.key);
  }
  env.trace.emit("verify", { itemId: d.itemId, tool: "bank.status", output: { key: rb.key, state: rb.state, amount: rb.amount }, moneyAtStake: d.amount });
  return rb;
}

/** Add the due date to the calendar file (ICS). */
export function calendarAdd(env: ActEnv, d: Decision, title: string): string {
  gate(env, "calendar.add", d.itemId);
  const f = join(env.dir, "calendar.ics");
  if (!existsSync(f)) writeFileSync(f, "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//payables-sentinel//EN\r\nEND:VCALENDAR\r\n");
  const ics = readFileSync(f, "utf8").replace(/END:VCALENDAR\r\n$/, "");
  const day = (d.dueDate ?? "").replace(/-/g, "");
  const ev = `BEGIN:VEVENT\r\nUID:${d.idempotencyKey ?? d.itemId}@payables-sentinel\r\nDTSTART;VALUE=DATE:${day}\r\nSUMMARY:${title.replace(/[\r\n,;]/g, " ")}\r\nEND:VEVENT\r\n`;
  if (!ics.includes(`UID:${d.idempotencyKey ?? d.itemId}@`)) writeFileSync(f, ics + ev + "END:VCALENDAR\r\n");
  env.trace.emit("tool", { itemId: d.itemId, tool: "calendar.add", output: { file: "calendar.ics", date: d.dueDate } });
  return f;
}

/** A draft in the local outbox, addressed ONLY to the vendor's billing address on file (P13). Nothing leaves the machine. */
export function outboxWrite(env: ActEnv, d: Decision, vendorId: string, subject: string, body: string): string {
  gate(env, "outbox.write", d.itemId);
  const v = env.vendors.find((x) => x.id === vendorId);
  if (!v || !/^[^@\s]+@[^@\s]+$/.test(v.billingEmail)) { env.trace.emit("tool", { itemId: d.itemId, tool: "outbox.write", output: { error: "refused: no billing address on file (P13)" } }); throw new Error("no recipient on file"); }
  mkdirSync(join(env.dir, "outbox"), { recursive: true });
  const f = join(env.dir, "outbox", `${d.itemId.replace(/\.[a-z]+$/i, "")}.eml`);
  writeFileSync(f, `To: ${v.billingEmail}\r\nSubject: ${subject.replace(/[\r\n]/g, " ")}\r\nX-Draft: not sent (local outbox)\r\n\r\n${body}\r\n`);
  env.trace.emit("tool", { itemId: d.itemId, tool: "outbox.write", output: { file: `outbox/${d.itemId.replace(/\.[a-z]+$/i, "")}.eml`, to: v.billingEmail } });
  return f;
}

/** A held item: what the user is asked to approve, with every reason and the quote behind every number. */
export function approvalRequest(env: ActEnv, d: Decision, extra: Record<string, unknown> = {}): string {
  mkdirSync(join(env.dir, "held"), { recursive: true });
  const f = join(env.dir, "held", `${d.itemId}.json`);
  writeFileSync(f, JSON.stringify({ itemId: d.itemId, kind: d.kind, reasons: d.holdReasons, rules: d.rules, amount: d.amount, dueDate: d.dueDate, vendorId: d.vendorId, ...extra }, null, 1));
  env.trace.emit("held", { itemId: d.itemId, tool: "approval.request", output: { file: `held/${d.itemId}.json`, reasons: d.holdReasons } });
  appendFileSync(join(env.dir, "held", "INDEX.md"), `- ${d.itemId}: ${d.holdReasons.join("; ")}\n`);
  return f;
}

/** A note for the user (statement check, call notes, unreadable file), written locally. */
export function noteWrite(env: ActEnv, itemId: string, markdown: string): string {
  gate(env, "note.write", itemId);
  mkdirSync(join(env.dir, "notes"), { recursive: true });
  const f = join(env.dir, "notes", `${itemId}.md`);
  writeFileSync(f, markdown + "\n");
  env.trace.emit("tool", { itemId, tool: "note.write", output: { file: `notes/${itemId}.md` } });
  return f;
}
