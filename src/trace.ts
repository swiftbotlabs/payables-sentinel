// The audit trail: one JSON line per step, each carrying the SHA-256 of the previous line's hash and its own canonical body.
// Editing one byte anywhere breaks `verify`. Every event is also pushed to live listeners (the monitor's SSE stream).
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import type { Mode, TraceEvent } from "./types.ts";

/** Canonical JSON: keys sorted at every level, so the hash does not depend on key order. */
export function canon(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v as object).filter((k) => (v as any)[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + canon((v as any)[k])).join(",") + "}";
  return JSON.stringify(v);
}
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export class Trace {
  seq = 0; prev = "genesis";
  readonly runId: string;
  listeners = new Set<(e: TraceEvent) => void>();
  constructor(public file: string, public mode: Mode, runId?: string) {
    this.runId = runId ?? new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "-" + randomBytes(2).toString("hex");
    mkdirSync(dirname(file), { recursive: true });
    // Continue an existing trace (e.g. an approval later on the same run): the chain carries on from its last line, never restarts.
    if (existsSync(file)) { const last = readFileSync(file, "utf8").trim().split("\n").pop(); if (last) { const e = JSON.parse(last); this.seq = e.seq; this.prev = e.hash; } }
  }
  emit(step: string, f: Omit<Partial<TraceEvent>, "seq" | "ts" | "runId" | "mode" | "prevHash" | "hash" | "step"> = {}): TraceEvent {
    const body = { seq: ++this.seq, ts: new Date().toISOString(), runId: this.runId, step, mode: this.mode, ...f, prevHash: this.prev };
    const hash = sha(canon(body));
    const e = { ...body, hash } as TraceEvent;
    appendFileSync(this.file, JSON.stringify(e) + "\n");
    this.prev = hash;
    for (const l of this.listeners) { try { l(e); } catch {} }
    return e;
  }
}

/** Recompute the chain of a trace file. Returns the number of events, or the first broken line. */
export function verifyTrace(file: string): { ok: boolean; events: number; brokenAt?: number; why?: string } {
  if (!existsSync(file)) return { ok: false, events: 0, why: "no such file" };
  const lines = readFileSync(file, "utf8").split("\n").filter(Boolean);
  let prev = "genesis";
  for (let i = 0; i < lines.length; i++) {
    let e: TraceEvent; try { e = JSON.parse(lines[i]); } catch { return { ok: false, events: i, brokenAt: i + 1, why: "not JSON" }; }
    const { hash, ...body } = e;
    if (body.prevHash !== prev) return { ok: false, events: i, brokenAt: i + 1, why: "prevHash does not match the line before" };
    if (sha(canon(body)) !== hash) return { ok: false, events: i, brokenAt: i + 1, why: "line content does not match its hash" };
    if (body.seq !== i + 1) return { ok: false, events: i, brokenAt: i + 1, why: "sequence gap" };
    prev = hash;
  }
  return { ok: true, events: lines.length };
}

/** A human story of a run, from its trace. */
export function replay(file: string): string {
  const ev: TraceEvent[] = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const out: string[] = [];
  for (const e of ev) {
    const t = e.ts.slice(11, 19), who = e.itemId ? `[${e.itemId}] ` : "";
    const d = e.decision as any, o = e.output as any;
    switch (e.step) {
      case "run-start": out.push(`${t} Run ${e.runId} started (${e.mode} mode).`); break;
      case "item": out.push(`${t} ${who}New item: ${(e.input as any)?.subject ?? ""}`); break;
      case "read": out.push(`${t} ${who}Read: ${(o?.why ?? "")}`); break;
      case "model": out.push(`${t} ${who}Model: ${o?.error ? "unavailable (" + o.error + ")" : o?.why ?? "proposal"}`); break;
      case "decide": out.push(`${t} ${who}Decision: ${d?.action?.toUpperCase()}${d?.holdReasons?.length ? " because " + d.holdReasons.join("; ") : ""}`); break;
      case "tool": out.push(`${t} ${who}Tool ${e.tool}: ${o?.error ? "FAILED " + o.error : o?.state ?? o?.file ?? "ok"}`); break;
      case "retry": out.push(`${t} ${who}Retry: ${(e.output as any)?.why}`); break;
      case "verify": out.push(`${t} ${who}Bank read-back: ${o?.state}`); break;
      case "injection": out.push(`${t} ${who}Instructions inside the content (not followed): ${(o?.lines ?? []).length} line(s)`); break;
      case "pressure": out.push(`${t} ${who}Looks like social engineering (${(o?.signals ?? []).join(", ")}): nothing sent or shared`); break;
      case "held": out.push(`${t} ${who}Held for approval.`); break;
      case "kill": out.push(`${t} KILL: ${JSON.stringify(e.output)}`); break;
      case "run-end": out.push(`${t} Run ended: ${JSON.stringify(e.output)}`); break;
      default: out.push(`${t} ${who}${e.step}`);
    }
  }
  return out.join("\n");
}
