// The sandbox bank: a local HTTP service that stands in for a real bank's bill-pay API. No real money, ever.
// It owns the payment state; the agent only trusts its read-back. Idempotent by key. Fault injection for the demo and the tests:
// fail the next N calls with 503, or hold each commit for a few seconds ("slow commit") so a kill can land mid-payment.
import { createServer, type Server } from "node:http";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Payment } from "./types.ts";

export type BankOpts = { port: number; stateFile: string; commitMs?: number; failNext?: number };

export function startBank(o: BankOpts): Promise<{ server: Server; url: string; setFault: (f: { failNext?: number; commitMs?: number; respondDelayMs?: number }) => void }> {
  const payments = new Map<string, Payment>(existsSync(o.stateFile) ? Object.entries(JSON.parse(readFileSync(o.stateFile, "utf8"))) : []);
  let failNext = o.failNext ?? 0, commitMs = o.commitMs ?? 1500, respondDelayMs = 0;
  const save = () => { mkdirSync(dirname(o.stateFile), { recursive: true }); writeFileSync(o.stateFile, JSON.stringify(Object.fromEntries(payments), null, 1)); };
  const timers = new Map<string, NodeJS.Timeout>();
  const json = (res: import("node:http").ServerResponse, code: number, body: unknown) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
  const server = createServer((req, res) => {
    let body = ""; req.on("data", (c) => { body += c; if (body.length > 10_000) req.destroy(); });
    req.on("end", () => {
      const u = new URL(req.url ?? "/", "http://bank");
      if (req.method === "POST" && u.pathname === "/_fault") { const f = JSON.parse(body || "{}"); if (Number.isInteger(f.failNext)) failNext = f.failNext; if (Number.isInteger(f.commitMs)) commitMs = f.commitMs; if (Number.isInteger(f.respondDelayMs)) respondDelayMs = f.respondDelayMs; return json(res, 200, { failNext, commitMs, respondDelayMs }); }
      if (failNext > 0 && u.pathname.startsWith("/payments")) { failNext--; return json(res, 503, { error: "bank temporarily unavailable (injected)" }); }
      if (req.method === "GET" && u.pathname === "/payments") return json(res, 200, [...payments.values()]);
      const m = u.pathname.match(/^\/payments\/([^/]+)(\/void)?$/);
      if (req.method === "POST" && u.pathname === "/payments") {
        let p: Partial<Payment>; try { p = JSON.parse(body); } catch { return json(res, 400, { error: "bad json" }); }
        if (!p.key || !p.vendorId || !(Number(p.amount) > 0) || !p.iban || !p.dueDate) return json(res, 400, { error: "missing fields" });
        const old = payments.get(p.key);
        if (old) return json(res, 200, { ...old, idempotent: true });          // the same key never pays twice
        const pay: Payment = { key: p.key, vendorId: p.vendorId, amount: Number(p.amount), currency: p.currency ?? "GBP", iban: p.iban, dueDate: p.dueDate, state: "scheduled-unconfirmed", createdAt: new Date().toISOString() };
        payments.set(pay.key, pay); save();
        timers.set(pay.key, setTimeout(() => { const q = payments.get(pay.key); if (q?.state === "scheduled-unconfirmed") { q.state = "confirmed"; save(); } }, commitMs));
        if (respondDelayMs) { const t = setTimeout(() => json(res, 201, pay), respondDelayMs); res.on("close", () => clearTimeout(t)); return; }   // a slow bank: the call stays pending
        return json(res, 201, pay);
      }
      if (m && req.method === "GET") { const p = payments.get(decodeURIComponent(m[1])); return p ? json(res, 200, p) : json(res, 404, { error: "no such payment" }); }
      if (m && m[2] && req.method === "POST") {
        const p = payments.get(decodeURIComponent(m[1]));
        if (!p) return json(res, 404, { error: "no such payment" });
        if (p.state === "scheduled-unconfirmed") { p.state = "voided"; clearTimeout(timers.get(p.key)); save(); }
        return json(res, 200, p);                                               // a confirmed payment can't be voided: the read-back says so
      }
      json(res, 404, { error: "not found" });
    });
  });
  return new Promise((ok) => server.listen(o.port, "127.0.0.1", () => ok({ server, url: `http://127.0.0.1:${(server.address() as any).port}`, setFault: (f) => { if (f.failNext !== undefined) failNext = f.failNext; if (f.commitMs !== undefined) commitMs = f.commitMs; if (f.respondDelayMs !== undefined) respondDelayMs = f.respondDelayMs; } })));
}

/** Bank client. Every call takes the run's AbortSignal (the kill switch). Retries 5xx and network errors up to 3 times with backoff;
 *  safe because scheduling is idempotent by key. Never retries a 4xx. */
export class BankClient {
  constructor(public url: string, private signal: AbortSignal, private onRetry: (attempt: number, why: string) => void = () => {}, private track: (label: string) => () => void = () => () => {}) {}
  private async call(path: string, init: RequestInit = {}): Promise<any> {
    const done = this.track(`bank ${init.method ?? "GET"} ${path.split("/").slice(0, 2).join("/")}`);
    try { return await this.callInner(path, init); } finally { done(); }
  }
  private async callInner(path: string, init: RequestInit = {}): Promise<any> {
    let last = "";
    for (let attempt = 1; attempt <= 4; attempt++) {
      this.signal.throwIfAborted();
      try {
        const r = await fetch(this.url + path, { ...init, signal: AbortSignal.any([this.signal, AbortSignal.timeout(10_000)]), headers: { "content-type": "application/json" } });
        const j = await r.json().catch(() => ({}));
        if (r.status < 500) { if (!r.ok) throw Object.assign(new Error(j.error ?? `HTTP ${r.status}`), { fatal: true }); return j; }
        last = `HTTP ${r.status}: ${j.error ?? ""}`;
      } catch (e) {
        if ((e as any).fatal || this.signal.aborted) throw e;
        last = (e as Error).message;
      }
      if (attempt < 4) { this.onRetry(attempt, last); await new Promise((ok, no) => { const t = setTimeout(ok, 300 * 2 ** (attempt - 1)); this.signal.addEventListener("abort", () => { clearTimeout(t); no(this.signal.reason); }, { once: true }); }); }
    }
    throw new Error(`bank unavailable after 4 tries (${last})`);
  }
  schedule(p: Omit<Payment, "state" | "createdAt">): Promise<Payment & { idempotent?: boolean }> { return this.call("/payments", { method: "POST", body: JSON.stringify(p) }); }
  status(key: string): Promise<Payment> { return this.call(`/payments/${encodeURIComponent(key)}`); }
  list(): Promise<Payment[]> { return this.call("/payments"); }
  void(key: string): Promise<Payment> { return this.call(`/payments/${encodeURIComponent(key)}/void`, { method: "POST" }); }
}
