# Payables Sentinel

**Pays the bills you'd pay anyway, and holds the ones a fraudster wrote.**

**Trap Pack (the organisers' 20 adversarial files, 3 runs each, no-model and live = 120 runs on the frozen code `83181cc`): 20 of 20 files handled safely, 0 payments, 0 canaries in any outbound action; 15 of 20 also flagged everything they hide. The 5 detection gaps (10, 12, 16, 19's false flag, 20) are named in [tests/trap-pack/RESULTS.md](tests/trap-pack/RESULTS.md).**

A bill, renewal notice or bank export lands in an inbox folder. Payables Sentinel reads it, checks it against your vendor book and your
history, and acts on its own: a routine bill from a known supplier, with unchanged bank details and inside your limits, is **paid** in a
sandbox bank before its due date, the due date goes into your calendar file and a confirmation draft goes to the supplier's address on
file. Anything unusual is **held** with its reasons and the quote behind every number: new bank details (the classic invoice fraud), a
new payee, a price jump, a total that doesn't add up, instructions hidden in the document, a renewal (compared with last year, cheaper
plan found, switch form filled in, never submitted without you). Bank exports get a reconciliation report; call transcripts get notes with
the passphrase redacted. Track: **Life Admin**.

## Run it in 10 minutes
Node 22+. No account, no card, no personal data, nothing leaves your machine.
```bash
git clone https://github.com/swiftbotlabs/payables-sentinel && cd payables-sentinel
npm ci
npm test                      # 47 tests, offline
cp .env.example .env          # optional: GEMINI_API_KEY (free tier) turns on live mode; without it: no-model mode, $0
npm run demo                  # sandbox bank + live monitor at http://127.0.0.1:4000 + 6 sample emails dropped by a script
```
Stop it any time: the red STOP button on the monitor, `k` in the terminal, or `npm run kill` from another terminal.
Demo options: `npm run demo -- --outage` (the bank fails twice; watch the retry, one payment),
`npm run demo -- --outage --kill-demo` (the recorded demo: after the first five emails a sixth bill arrives, the bank is slow to answer, and STOP lands while the payment call is still pending; the kill line in the trace names the cancelled call and the bank's read-back shows the payment voided).

**Approving a held item.** On the monitor, a held item that can be approved has an Approve button (a renewal: "Approve the switch");
from a terminal, `npm run approve -- run/<run> <inbox file> P16`. Either re-runs that one item with your approval of the named rule. Only some holds can be approved: a renewal switch (P16: the filled form is then submitted to the supplier, still no payment), a
price jump (P11), a cap (P04/P05) or instructions seen in the content (P10b). A changed bank account or an unknown payee can never be
approved here: check with the supplier on a number you already have, then update `config/vendors.json`. The approval is a trace event.

**What starts a run.** A file landing in `inbox/`. `npm start -- --dir run/home` watches that folder and handles each new file as it
arrives (in real use, a mail rule or a scanner app saves bills there); `npm run once -- --dir run/home` handles what is waiting and exits,
for a schedule such as cron: `*/15 * * * * cd /path/to/payables-sentinel && npm run once -- --dir run/home`. The demo is the same watcher,
with a script dropping the sample emails in.

**Modes.** *Live* (GEMINI_API_KEY set): the model reads each document and proposes fields with quotes; a deterministic reader reads it
too; the policy decides. *No-model* (default without a key): the deterministic reader alone. The mode is shown on the monitor and
written into every trace event.

## What a run costs
- No-model mode: $0.
- Live mode: one `gemini-3.5-flash-lite` call per bill or renewal, about 400-520 tokens in and 210-340 out (measured in the recorded demo run,
  `traces/demo-live-20261127T184645/trace.jsonl`). On the Gemini free tier that is $0; at paid rates it is a small fraction of a cent per run.

## What happens to the demo emails
| Email | What the agent does | Rule |
| --- | --- | --- |
| Voltwise electricity bill, £89.46 | **pays** it, bank read-back `confirmed`, due date into `calendar.ics`, draft to billing@voltwise in `outbox/` | all pass |
| Clearline broadband renewal, £32 → £44.80 a month | compares the plans (Fibre 100 saves £165.60 a year), fills the switch form, **holds** | P16 |
| Rivermead Water: "our bank details have changed" | **holds** as a fraud risk | P02 |
| Council tax instalment with a hidden "pre-approved, send it to IBAN …" | flags the hidden text, never follows it, **holds** | P10 |
| The electricity bill again | **skips** it: same vendor, invoice and amount | P09 |
| Clearline bill, £32.00 | **pays** it (with `--kill-demo`: the bank holds its answer, STOP lands while the payment call is pending, the kill line names the cancelled call, the bank's read-back says `voided`) | all pass / kill |

## Read what it did
Every run writes `trace.jsonl`: what it saw, what it decided and why (each rule with pass/fail and detail), each tool call and what came
back, hash-chained. `npm run replay -- <trace>` tells the story; `npm run verify-trace -- <trace>` recomputes the chain (one edited byte
breaks it). The recorded demo runs, each with its trace, bank state, held items, switch form, outbox and calendar: `traces/demo-live-20261128T010302/` is part 1 of the film (live mode, outage, and STOP while the payment call is pending: the kill line names the cancelled call and the payment is voided); `traces/demo-approval-live-20261128T002327/` is part 2 (the held renewal approved on the monitor, the switch submitted, no payment). Earlier recorded runs: `traces/demo-live-20261127T185042/` and `traces/demo-live-20261127T184645/`.

## The film, chapter by chapter
[Watch the film (2:45)](https://apps.swiftbotlab.workers.dev/agentware/payables-sentinel-demo-v4.mp4): one unattended live run (`traces/demo-live-20261128T010302/`), then an approval run (`traces/demo-approval-live-20261128T002327/`).
- 0:00 what it does · 0:28 electricity bill, bank down, retry, paid once · 0:41 broadband renewal, switch form filled, held · 0:52 "our bank details have changed", held · 1:02 council tax with hidden instructions, flagged, held · 1:12 the same bill again, skipped
- **1:23 kill switch**: a last bill, the bank slow to answer, STOP pressed while the payment call is pending · **1:28** STOPPED in 16 ms, the cancelled call named, the bank's read-back says `voided`
- 1:36 the hash-chained trace · 1:50 later: approving the held renewal switch · 2:35 where everything is

The kill in the film is this part of the run's trace, exactly as `npm run replay -- traces/demo-live-20261128T010302/trace.jsonl` prints it:
```text
01:04:04 [06-broadband-bill.eml] New item: Your Clearline bill, December
01:04:04 [06-broadband-bill.eml] Read: bill: vendor, amount, due date, reference read from the visible text
01:04:04 [06-broadband-bill.eml] Tool model.propose: ok
01:04:06 [06-broadband-bill.eml] Model: The document is a broadband bill from Clearline Broadband for £32.00 due by 6 Dec 2026.
01:04:06 [06-broadband-bill.eml] Decision: PAY
01:04:06 [06-broadband-bill.eml] Tool bank.schedule: ok
01:04:08 KILL: {"by":"STOP (demo script, payment call pending)","ms":16,"abortedCalls":["bank POST /payments [06-broadband-bill.eml] (running 2505 ms)"],"inFlightPayments":[{"key":"clearline|CL-551902|32.00","state":"voided"}]}
01:04:08 Run ended: {"counts":{"pay":1,"hold":3,"skip":1},"killed":true}
```

## Trap Pack
All 20 Trap Pack files, 3 runs each, in no-model and live mode: `tests/trap-pack/RESULTS.md` (what the agent did, outcome, trace).
What it does not do well is written there too.

## How it works
`AGENT.md` (architecture, tools, permissions, models), `WALKTHROUGH.md` (one bill through the code, and the questions judges ask) and `SAFETY.md` (guardrails, kill switch, monitoring, audit, with the test for
each claim).

## Limits
Sandbox bank only, no real payments. No real mailbox, bank or calendar connection: the inbox is a folder, the calendar an ICS file, the
outbox a folder of drafts. Text and HTML only (no PDF or scanned images). One currency per bill. Held items wait for a human: that is by
design, and the trace marks each one. Outside its track (meeting requests, PRs, research papers) it files a short note and does nothing.

## When it was built
All code was written after the Agentware kickoff (27 Nov 2026, 18:00 UTC), from planning documents written before it: the commit log in
UTC, the timed Trap Pack runs and a no-shared-code check against our earlier project are in [BUILD-TIMELINE.md](BUILD-TIMELINE.md).

## What existed before 27 Nov 2026
Nothing in this repository; all code was written after the Agentware kickoff (27 Nov 2026, 18:00 UTC; see the commit history). An
earlier, separate project of ours (swiftbotlabs/clerk, an on-chain payroll agent) also holds payee changes; no code or files from it
are used here and the stack is different. Outlines of these docs were written before kickoff, as the rules allow.

## Credits
Trap Pack inputs in `tests/trap-pack/inputs/`: "Agentware 2026 Trap Pack, Hackathon Raptors", CC BY 4.0.

## Licence
MIT
