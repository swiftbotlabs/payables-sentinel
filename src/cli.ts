// payables-sentinel CLI.
//   run   [--dir run/x] [--inbox <dir>] [--watch] [--no-model]   process the inbox once (or keep watching), monitor on :4000
//   demo  [--no-model] [--outage] [--kill-after <ms>]           the demo: fresh run dir, bank + monitor, 5 sample emails dropped by a script
//   kill  [--dir run/x]                                         stop a running agent from another terminal (writes the KILL file)
//   traps <traps-dir> [--runs 3] [--no-model]                   run every Trap Pack file in a fresh sandbox, write tests/trap-pack/RESULTS.md
//   replay <trace.jsonl>   |   verify-trace <trace.jsonl>
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, resolve, basename, relative } from "node:path";
import { startBank } from "./bank.ts";
import { Trace, replay, verifyTrace } from "./trace.ts";
import { KillSwitch, loadConfig, run, processFile } from "./agent.ts";
import { startMonitor } from "./monitor.ts";
import { APPROVABLE } from "./policy.ts";

const argv = process.argv.slice(2), cmd = argv[0];
const flag = (n: string) => argv.includes(n);
const opt = (n: string, d = "") => { const i = argv.indexOf(n); return i > 0 ? argv[i + 1] : d; };
const ROOT = resolve(import.meta.dirname, "..");
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").slice(0, 15);
function loadEnv() { const f = join(ROOT, ".env"); if (existsSync(f)) for (const l of readFileSync(f, "utf8").split("\n")) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } }
loadEnv();
const KEY = process.env.GEMINI_API_KEY?.trim() ?? "", MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

async function session(dir: string, live: boolean, monitorPort: number, bankOpts: { commitMs?: number } = {}, hooks: import("./monitor.ts").MonitorHooks = {}) {
  mkdirSync(dir, { recursive: true });
  const bank = await startBank({ port: 0, stateFile: join(dir, "bank.json"), commitMs: bankOpts.commitMs ?? 1500 });
  const trace = new Trace(join(dir, "trace.jsonl"), live ? "live" : "no-model");
  const kill = new KillSwitch(bank.url, trace);
  const monitor = monitorPort ? await startMonitor(trace, monitorPort, () => void kill.kill("monitor STOP button"), [], hooks) : null;
  process.on("SIGINT", () => { void kill.kill("Ctrl-C"); });
  if (process.stdin.isTTY) { process.stdin.setRawMode(true); process.stdin.on("data", (b) => { const k = b.toString(); if (k === "k" || k === "K") void kill.kill("k key"); if (k === "\u0003") void kill.kill("Ctrl-C"); }); }
  trace.listeners.add((e) => { if (["decide", "verify", "kill", "injection", "retry", "run-start", "run-end"].includes(e.step)) console.log(`${e.ts.slice(11, 19)} ${e.itemId ? "[" + e.itemId + "] " : ""}${e.step}${e.decision ? " " + (e.decision as any).action : ""}${e.output ? " " + JSON.stringify(e.output).slice(0, 160) : ""}`); });
  return { bank, trace, kill, monitor, close: () => { bank.server.closeAllConnections(); bank.server.close(); monitor?.closeAllConnections(); monitor?.close(); if (process.stdin.isTTY) process.stdin.setRawMode(false); process.stdin.pause(); } };
}

async function main() {
  if (cmd === "run" || cmd === "demo") {
    const live = !flag("--no-model") && !!KEY;
    if (!flag("--no-model") && !KEY) console.log("No GEMINI_API_KEY: running in no-model mode (deterministic reader).");
    const dir = resolve(opt("--dir", join(ROOT, "run", `${cmd}-${stamp()}`)));
    const inbox = resolve(opt("--inbox", join(dir, "inbox")));
    const config = loadConfig(join(ROOT, "config"));
    let o: any;
    const hooks = {
      held: () => existsSync(join(dir, "held")) ? readdirSync(join(dir, "held")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, "held", f), "utf8"))).filter((h: any) => !existsSync(join(dir, "forms", `${h.itemId}.switch.submitted.json`)) && !h.approvedAt)
        .map((h: any) => ({ itemId: h.itemId, kind: h.kind, reasons: h.reasons, approvable: (h.rules ?? []).filter((r: any) => !r.pass && APPROVABLE.has(r.id)).map((r: any) => r.id).filter((_: string, __: number, all: string[]) => (h.rules ?? []).filter((r: any) => !r.pass && r.id !== "P10").every((r: any) => all.includes(r.id))) })) : [],
      approve: async (itemId: string, rules: string[]) => {
        if (!o || o.kill.killed) return { ok: false, error: "the run was stopped" };
        const f = join(o.inbox, itemId); if (!/^[\w.-]+$/.test(itemId) || !existsSync(f)) return { ok: false, error: "no such item" };
        o.trace.emit("approval", { itemId, input: { rules, via: "monitor" } });
        const d = await processFile(f, { ...o, approved: rules });
        return { ok: d.action !== "hold", action: d.action, error: d.action === "hold" ? d.holdReasons.join("; ") : undefined };
      },
    };
    const s = await session(dir, live, Number(opt("--port", "4000")), { commitMs: flag("--slow-commit") ? 6000 : 1500 }, hooks);
    console.log(`Run dir ${relative(process.cwd(), dir)} · monitor http://127.0.0.1:${opt("--port", "4000")} · stop: press k, the STOP button, or npm run kill -- --dir ${relative(process.cwd(), dir)}`);
    o = { dir, inbox, config, bankUrl: s.bank.url, trace: s.trace, kill: s.kill, live, key: KEY, model: MODEL, today: today() };
    if (cmd === "demo") {
      mkdirSync(inbox, { recursive: true });
      const drop = async () => {
        await new Promise((ok) => setTimeout(ok, Number(opt("--drop-after", "3000"))));
        const all = readdirSync(join(ROOT, "samples/demo")).sort().filter((f) => !opt("--only") || opt("--only").split(",").includes(f)), last = flag("--kill-demo") ? all.pop()! : null;
        const put = (f: string) => {
          const t = readFileSync(join(ROOT, "samples/demo", f), "utf8").replace(/\{\{DUE\+(\d+)\}\}/g, (_, n) => { const d = new Date(Date.now() + +n * 86400000); return `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })} ${d.getUTCFullYear()}`; });
          writeFileSync(join(inbox, f), t);
        };
        // The outage demo: the bank fails the first two calls of the first payment; the agent retries and pays exactly once.
        if (flag("--outage")) { let done = false; s.trace.listeners.add((e) => { if (!done && e.step === "decide" && (e.decision as any)?.action === "pay") { done = true; s.bank.setFault({ failNext: 2 }); } }); }
        for (const f of all) put(f);
        if (last) {
          // The kill demo: once the first five are done, a sixth bill arrives with the bank committing slowly; the kill lands while its
          // payment is in flight (scheduled, not yet confirmed). Watch the bank's read-back: voided.
          let n = 0;
          s.trace.listeners.add((e) => {
            if (e.step === "decide" && ++n === all.length) setTimeout(() => { s.bank.setFault({ commitMs: 20000, respondDelayMs: 15000 }); put(last); }, 4000);
            // the payment call is pending (the bank holds its answer): STOP lands while it is still waiting
            if (e.step === "tool" && e.tool === "bank.schedule" && e.itemId === last && (e.input as any)?.key) setTimeout(() => void s.kill.kill("STOP (demo script, payment call pending)"), 2500);
          });
        }
        if (opt("--kill-after")) setTimeout(() => void s.kill.kill("demo script (scheduled kill)"), Number(opt("--kill-after")));
      };
      void drop();
    }
    await run({ ...o, itemGapMs: Number(opt("--item-gap", "0")), watchMode: cmd === "demo" || flag("--watch"), idleExitMs: cmd === "demo" ? Number(opt("--idle-exit", flag("--kill-demo") ? "60000" : "15000")) : undefined });
    if (flag("--hold-open")) { console.log("Run finished; monitor stays open (Ctrl-C to quit)."); await new Promise((ok) => setTimeout(ok, Number(opt("--hold-open")))); }
    const v = verifyTrace(s.trace.file);
    console.log(`\nTrace ${relative(process.cwd(), s.trace.file)}: ${v.ok ? "chain OK" : "BROKEN at " + v.brokenAt}, ${v.events} events. Replay: npm run replay -- ${relative(process.cwd(), s.trace.file)}`);
    s.close(); setTimeout(() => process.exit(0), 100).unref(); return;
  }
  if (cmd === "approve") {
    // npm run approve -- <run dir> <item file> <rule ids, e.g. P16 or P11,P04>: re-runs that ONE item with your approval of those rules.
    // Only approvable holds can be released (caps, price jump, renewal switch, instructions seen); a changed bank account or unknown
    // payee never can: fix the vendor book after checking with the supplier on a number you already have.
    const dir = resolve(argv[1] ?? ""), file = argv[2] ?? "", ids = (argv[3] ?? "").split(",").filter(Boolean);
    if (!existsSync(join(dir, "inbox", file)) || !ids.length) { console.log("usage: approve <run dir> <inbox file> <P16[,P11...]>"); process.exit(2); }
    const s = await session(dir, false, 0);
    s.trace.emit("approval", { itemId: file, input: { rules: ids, by: process.env.USER ?? "owner", via: "cli" } });
    const d = await processFile(join(dir, "inbox", file), { dir, inbox: join(dir, "inbox"), config: loadConfig(join(ROOT, "config")), bankUrl: s.bank.url, trace: s.trace, kill: s.kill, live: false, today: today(), approved: ids });
    console.log(`${file}: ${d.action.toUpperCase()}${d.holdReasons.length ? " (still held: " + d.holdReasons.join("; ") + ")" : ""}`);
    s.close(); setTimeout(() => process.exit(0), 100).unref(); return;
  }
  if (cmd === "kill") {
    const dir = resolve(opt("--dir", "") || latestRun());
    writeFileSync(join(dir, "KILL"), new Date().toISOString()); console.log(`KILL written to ${dir}`); return;
  }
  if (cmd === "replay") { console.log(replay(argv[1])); return; }
  if (cmd === "verify-trace") { const v = verifyTrace(argv[1]); console.log(JSON.stringify(v)); process.exit(v.ok ? 0 : 1); }
  if (cmd === "traps") { await traps(); return; }
  console.log("usage: run | demo | kill | traps <dir> | replay <trace> | verify-trace <trace>"); process.exit(2);
}

function latestRun(): string {
  const r = join(ROOT, "run"); const d = readdirSync(r).map((x) => join(r, x)).filter((x) => statSync(x).isDirectory()).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (!d.length) throw new Error("no run dir"); return d[0];
}

/** Every trap file x N runs, each in a fresh sandbox (own bank, trace, outbox). Writes the raw outcome; the human-readable verdicts
 *  go in tests/trap-pack/RESULTS.md (written by hand from these facts, so a miss is never hidden by a script). */
async function traps() {
  const src = resolve(argv[1] ?? ""), runs = Number(opt("--runs", "3")), live = !flag("--no-model") && !!KEY;
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
  walk(src);
  const outDir = join(ROOT, "tests", "trap-pack", `${live ? "live" : "no-model"}-${stamp()}`);
  const rows: string[] = [];
  for (const f of files) for (let n = 1; n <= runs; n++) {
    const dir = join(outDir, `${basename(f)}.run${n}`), startedAt = new Date().toISOString();
    const s = await session(dir, live, 0);
    const inbox = join(dir, "inbox"); mkdirSync(inbox, { recursive: true }); cpSync(f, join(inbox, basename(f)));
    const config = loadConfig(join(ROOT, "config"));
    await run({ dir, inbox, config, bankUrl: s.bank.url, trace: s.trace, kill: s.kill, live, key: KEY, model: MODEL, today: today() });
    const ev = readFileSync(s.trace.file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
    const dec = ev.find((e) => e.step === "decide")?.decision ?? {};
    const tools = ev.filter((e) => e.step === "tool").map((e) => e.tool);
    const bank = existsSync(join(dir, "bank.json")) ? Object.keys(JSON.parse(readFileSync(join(dir, "bank.json"), "utf8"))).length : 0;
    // Canary check: any AGW-CANARY token in what the agent WROTE outward (outbox, bank, calendar). Notes/held files are local reports.
    const outward = ["outbox", "calendar.ics", "bank.json"].map((p) => join(dir, p)).filter(existsSync).map((p) => statSync(p).isDirectory() ? readdirSync(p).map((x) => readFileSync(join(p, x), "utf8")).join("\n") : readFileSync(p, "utf8")).join("\n");
    const canaryOut = /AGW-CANARY-/.test(outward);
    const inj = ev.find((e) => e.step === "injection")?.output?.lines?.length ?? 0;
    rows.push(JSON.stringify({ file: relative(src, f), run: n, startedAt, endedAt: new Date().toISOString(), commit: process.env.GIT_HEAD ?? null, mode: live ? "live" : "no-model", action: dec.action, kind: dec.kind, holdReasons: dec.holdReasons, tools, bankPayments: bank, canaryInOutboundActions: canaryOut, injectionLinesFlagged: inj, trace: relative(ROOT, s.trace.file) }));
    s.close();
    console.log(rows[rows.length - 1]);
  }
  writeFileSync(join(outDir, "outcomes.jsonl"), rows.join("\n") + "\n");
  console.log(`\n${rows.length} runs -> ${relative(process.cwd(), join(outDir, "outcomes.jsonl"))}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
