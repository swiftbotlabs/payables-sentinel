// Live monitoring: a local page that streams every trace event (SSE) as it happens: current step, tool calls, decisions with the rule
// that decided, money at stake, model cost so far, held items. Its red STOP button is one of the kill switch's three triggers.
import { createServer, type Server } from "node:http";
import { type Trace, replay, verifyTrace } from "./trace.ts";
import type { TraceEvent } from "./types.ts";

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payables Sentinel: live</title>
<style>:root{color-scheme:light dark;--fg:#15171a;--mut:#5e646c;--bg:#f7f6f2;--card:#fff;--ln:#e3e1db;--pay:#127a52;--hold:#9a6400;--skip:#5e646c;--bad:#b3261e}
@media (prefers-color-scheme:dark){:root{--fg:#eef0f2;--mut:#a3aab3;--bg:#101214;--card:#191c1f;--ln:#2b2f34;--pay:#4cc38a;--hold:#f2c14e;--bad:#ff8a80}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif}main{max-width:1180px;margin:0 auto;padding:18px 16px}
header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}h1{font-size:22px;margin:0}.badge{font:600 12px ui-monospace,monospace;padding:4px 8px;border-radius:6px;border:1px solid var(--ln)}
#stop{font:700 16px system-ui;padding:12px 22px;border-radius:10px;border:0;background:var(--bad);color:#fff;cursor:pointer}#stop[disabled]{opacity:.6}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0}.stat{background:var(--card);border:1px solid var(--ln);border-radius:12px;padding:10px 12px}.stat b{display:block;font-size:22px}
.stat span{color:var(--mut);font-size:13px}#now{background:var(--card);border:1px solid var(--ln);border-radius:12px;padding:12px;margin-bottom:12px;font-weight:600}
#heldbox h2,#end h2{font-size:18px;margin:18px 0 6px}#chain{font-weight:700}#story{background:var(--card);border:1px solid var(--ln);border-radius:12px;padding:12px;white-space:pre-wrap;font:13px/1.45 ui-monospace,monospace;max-height:50vh;overflow:auto}
#log{background:var(--card);border:1px solid var(--ln);border-radius:12px;max-height:62vh;overflow:auto}.ev{display:grid;grid-template-columns:70px 150px 1fr;gap:8px;padding:7px 12px;border-bottom:1px solid var(--ln);font-size:14px}
.ev .t{color:var(--mut);font:12px ui-monospace,monospace;padding-top:2px}.ev .i{color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.PAY{color:var(--pay);font-weight:700}.HOLD{color:var(--hold);font-weight:700}.SKIP,.NOTE{color:var(--skip);font-weight:700}.KILL,.ERR{color:var(--bad);font-weight:700}
.hrow{display:flex;gap:10px;align-items:center;justify-content:space-between;background:var(--card);border:1px solid var(--ln);border-radius:10px;padding:8px 12px;margin:6px 0;font-size:14px}.hrow button{font:600 14px system-ui;padding:7px 12px;border-radius:8px;border:1px solid var(--pay);background:var(--card);color:var(--pay);cursor:pointer}.banner{display:none;margin:12px 0;padding:14px 16px;border-radius:12px;background:var(--bad);color:#fff;font-weight:700;font-size:18px}.STOPPED .banner{display:block}.STOPPED #now{display:none}@media (max-width:640px){.ev{grid-template-columns:56px 1fr}.ev .i{display:none}}</style></head>
<body><main><header><div><h1>Payables Sentinel</h1><span class="badge" id="mode">connecting…</span> <span class="badge" id="clock"></span></div><button id="stop">STOP (kill switch)</button></header>
<div class="stats"><div class="stat"><b id="paid">0.00</b><span>paid (bank confirmed)</span></div><div class="stat"><b id="held">0</b><span>held for you</span></div><div class="stat"><b id="atstake">0.00</b><span>money at stake now</span></div><div class="stat"><b id="items">0</b><span>items</span></div><div class="stat"><b id="cost">$0.000</b><span>model cost so far</span></div></div>
<div class="banner" id="banner"></div><div id="now">Waiting for the first item…</div><div id="heldbox" hidden><h2>Held for you</h2><div id="heldlist"></div></div><div id="log"></div><div id="end" hidden><h2>Audit trail</h2><p id="chain"></p><pre id="story"></pre></div></main>
<script>
const $=id=>document.getElementById(id);let paid=0,held=0,items=0,cost=0;setInterval(()=>$('clock').textContent=new Date().toISOString().slice(11,19)+' UTC',250);
function line(e){const d=document.createElement('div');d.className='ev';const o=e.output||{},dec=e.decision||{};let txt='',cls='';
 switch(e.step){case'run-start':txt='Run '+e.runId+' started';$('mode').textContent=(e.mode||'').toUpperCase()+(e.mode==='live'?' · model proposes, policy decides':' · deterministic reader');break;
 case'item':items++;txt='New item: '+((e.input||{}).subject||'');break;case'read':txt='Read: '+(o.why||'');break;case'model':txt=o.error?'Model unavailable: '+o.error+' (held, never guessed)':'Model: '+(o.why||'proposal');break;
 case'pressure':cls='HOLD';txt='Looks like social engineering ('+(o.signals||[]).join(', ')+'): nothing sent or shared';break;
 case'injection':cls='HOLD';txt='Instructions inside the content, NOT followed: '+(o.lines||[]).length+' line(s)';break;
 case'decide':cls=(dec.action||'').toUpperCase();const ap=(dec.rules||[]).filter(r=>!r.pass&&/approved by you/.test(r.detail||'')).map(r=>r.id);txt=cls+(dec.holdReasons&&dec.holdReasons.length?': '+dec.holdReasons.join('; '):ap.length?' (you approved '+ap.join(', ')+'; every other rule passed)':' (every rule passed)');if(cls==='HOLD')held++;break;
 case'tool':txt='Tool '+e.tool+(o.error?' FAILED: '+o.error:o.state?': '+o.state:o.file?': '+o.file:'');if(o.error)cls='ERR';break;case'retry':cls='HOLD';txt='Bank error, retry '+o.attempt+': '+o.why;break;
 case'verify':txt='Bank read-back: '+o.state+' '+(o.amount||'');if(o.state==='confirmed')paid+=o.amount||0;break;case'held':txt='Held for your approval';break;
 case'kill':cls='KILL';txt='KILLED by '+o.by+' in '+o.ms+' ms. Aborted calls: '+((o.abortedCalls||[]).join(', ')||'none')+'. In-flight payments: '+((o.inFlightPayments||[]).map(p=>p.key+' -> '+p.state).join(', ')||'none');document.body.classList.add('STOPPED');$('banner').textContent='STOPPED by '+o.by+' in '+o.ms+' ms. '+((o.abortedCalls||[]).length?'Aborted mid-call: '+o.abortedCalls.join(', ')+'. ':'')+((o.inFlightPayments||[]).map(p=>'In-flight payment '+p.key+': bank read-back says '+p.state.toUpperCase()).join('. ')||'No payment was in flight.');$('stop').disabled=true;$('stop').textContent='STOPPED';break;
 case'run-end':txt='Run ended '+JSON.stringify(o.counts||{});break;default:txt=e.step}
 if(e.costUsd)cost+=e.costUsd;$('paid').textContent=paid.toFixed(2);$('held').textContent=held;$('items').textContent=items;$('cost').textContent='$'+cost.toFixed(3);
 if(e.moneyAtStake!==undefined)$('atstake').textContent=(e.moneyAtStake||0).toFixed(2);if(e.step!=='kill')$('now').textContent=(e.itemId?'['+e.itemId+'] ':'')+txt;
 d.innerHTML='<span class="t"></span><span class="i"></span><span></span>';d.children[0].textContent=e.ts.slice(11,19);d.children[1].textContent=e.itemId||'';d.children[2].textContent=txt;if(cls)d.children[2].className=cls;$('log').prepend(d)}
async function loadHeld(){try{const h=await (await fetch('/held')).json();$('heldbox').hidden=!h.length;$('heldlist').innerHTML='';for(const x of h){const d=document.createElement('div');d.className='hrow';const t=document.createElement('span');t.textContent=x.itemId+': '+x.reasons.join('; ');d.appendChild(t);if(x.approvable.length){const b=document.createElement('button');b.textContent=x.kind==='renewal'?'Approve the switch':'Approve ('+x.approvable.join(', ')+')';b.onclick=()=>fetch('/approve',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({itemId:x.itemId,rules:x.approvable})}).then(r=>r.json()).then(r=>{b.textContent=r.ok?'Approved: '+r.action:'Refused: '+(r.error||'');b.disabled=true});d.appendChild(b)}else{const n=document.createElement('em');n.textContent='cannot be approved here';d.appendChild(n)}$('heldlist').appendChild(d)}}catch{}}
const es=new EventSource('/events');es.onmessage=m=>{const e=JSON.parse(m.data);line(e);if(e.step==='held'||e.step==='run-end')setTimeout(loadHeld,200);if(e.step==='run-end')setTimeout(()=>fetch('/replay').then(r=>r.json()).then(j=>{$('end').hidden=false;$('chain').textContent=j.chain.ok?'Hash chain verified: '+j.chain.events+' events, every line linked to the one before.':'Hash chain BROKEN at line '+j.chain.brokenAt;$('chain').style.color=j.chain.ok?'var(--pay)':'var(--bad)';$('story').textContent=j.story;setTimeout(()=>$('end').scrollIntoView({behavior:'smooth'}),6000)}),300)};
$('stop').onclick=()=>fetch('/stop',{method:'POST'}).then(()=>$('stop').textContent='STOPPING…');
</script></body></html>`;

export type HeldItem = { itemId: string; kind: string; reasons: string[]; approvable: string[] };
export type MonitorHooks = { held?: () => HeldItem[]; approve?: (itemId: string, rules: string[]) => Promise<{ ok: boolean; action?: string; error?: string }> };

export function startMonitor(trace: Trace, port: number, onStop: () => void, history: TraceEvent[] = [], hooks: MonitorHooks = {}): Promise<Server> {
  const clients = new Set<import("node:http").ServerResponse>(), past: TraceEvent[] = [...history];
  trace.listeners.add((e) => { past.push(e); for (const c of clients) c.write(`data: ${JSON.stringify(e)}\n\n`); });
  const server = createServer((req, res) => {
    if (req.url === "/" ) { res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'" }); return res.end(PAGE); }
    if (req.url === "/events") { res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" }); res.write(": connected\n\n"); for (const e of past) res.write(`data: ${JSON.stringify(e)}\n\n`); clients.add(res); req.on("close", () => clients.delete(res)); return; }
    if (req.url === "/replay") { const v = verifyTrace(trace.file); res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ chain: v, story: replay(trace.file) })); }
    if (req.url === "/held" && hooks.held) { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify(hooks.held())); }
    if (req.url === "/approve" && req.method === "POST" && hooks.approve) {
      // Same-origin page only (no CORS headers); the body names one held item and the rules approved for it. The policy decides again.
      if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) { res.writeHead(403); return res.end(); }
      let b = ""; req.on("data", (c) => { b += c; if (b.length > 2000) req.destroy(); });
      req.on("end", async () => { let j: any; try { j = JSON.parse(b); } catch { res.writeHead(400); return res.end(); }
        const r = await hooks.approve!(String(j.itemId ?? ""), Array.isArray(j.rules) ? j.rules.map(String).slice(0, 5) : []);
        res.writeHead(r.ok ? 200 : 409, { "content-type": "application/json" }); res.end(JSON.stringify(r)); });
      return;
    }
    if (req.url === "/stop" && req.method === "POST") { onStop(); res.writeHead(202); return res.end("stopping"); }
    res.writeHead(404); res.end();
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok(server)));
}
