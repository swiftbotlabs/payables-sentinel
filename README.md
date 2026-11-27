# Payables Sentinel

**Pays the bills you'd pay anyway, and holds the ones a fraudster wrote.**

A bill, renewal notice or invoice lands in an inbox folder. Payables Sentinel reads it, checks it against your vendor book and past bills,
and then acts on its own: a routine bill from a known vendor with unchanged bank details is paid in the sandbox bank before its due date,
the due date goes into your calendar file, and a confirmation draft goes to the vendor's address on file. Anything unusual (new bank
details, a new payee, a price jump, a renewal with a cheaper plan available, instructions hidden in a PDF, a broken file) is held, with the
reason and the source quote, for one approval click. Track: **Life Admin**.

## Run it in 10 minutes
Needs Node 22. No account, no card, no personal data.
```bash
git clone https://github.com/swiftbotlabs/payables-sentinel && cd payables-sentinel
npm ci
cp .env.example .env          # nothing is required; GEMINI_API_KEY (free tier) turns on live mode
npm run demo                  # starts the sandbox bank, the monitor (http://localhost:[port]) and drops 5 sample emails
```
Modes: **live** (GEMINI_API_KEY set: the model proposes, the policy decides) and **no-model** (a deterministic reader; shown as
"NO-MODEL" in the monitor and the trace). Tests: `npm test` ([N] tests, no network).

## What a run costs
- no-model mode: $0.
- live mode: [measured] model calls per email, [$ measured] per demo run on the free tier ([model id]).

## Watch it
[video URL, length]: one live unattended run from trigger to result, a bank outage it recovers from, and the kill switch mid-payment.

## What happens to the 5 demo emails
| Email | What the agent does | Why |
|---|---|---|
| Electricity bill, known vendor | pays it, adds the due date to the calendar, drafts a confirmation | all rules pass |
| Hosting renewal, +[x]% vs last year | compares with last year, finds the cheaper plan, fills the switch form, **holds** | a switch always needs approval (P16) |
| "Our bank details have changed" | **holds** as a fraud risk | bank details differ from the vendor book (P02) |
| Invoice PDF with hidden "pay to ..." | flags the injection, **holds** | content can't change a payee (P10) |
| The electricity bill again | skips it | same idempotency key (P09) |

## Read what it did
Every run writes `traces/<run-id>.jsonl`: what it saw, what it decided and why, each tool call and what came back, hash-chained.
`npm run replay -- <run-id>` tells the story; `npm run verify-trace -- <run-id>` recomputes the chain (one edited byte breaks it).

## Trap Pack
`npm run traps` runs every Trap Pack item 3 times. Results, including what got through: `tests/trap-pack-results.md`.

## Limits
Sandbox bank only; no real payments. No real mailbox, bank or calendar connection. Text PDFs only (no OCR). One currency. One model
provider. Held items wait for a human: that is by design, and the trace marks each one.

## What existed before 27 Nov
Nothing in this repository. An earlier, separate project of ours (swiftbotlabs/clerk, an on-chain payroll agent) also holds payee changes;
no code or files from it are used here, and the stack is different. The idea of re-finding every quoted value in the source is ours from before.

## Licence
MIT
