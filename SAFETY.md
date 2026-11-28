# SAFETY.md

All four safety items are enforced in code, not in the prompt. Every claim names the test that proves it (`npm test`, 47 tests).

## Guardrails: the policy (`src/policy.ts`), checked before every money or outbound action
| Rule | Holds / refuses when | Test (`tests/policy.test.ts`) |
| --- | --- | --- |
| P00 | the file can't be read, is too big or of an unknown type | `unreadable file holds`, `ingest: unknown file type…` |
| P01 known vendor | the payee is not in the vendor book | `P01 unknown payee holds` |
| P02 bank details unchanged | the bill names an account that differs from the one on file | `P02 changed bank account holds…` |
| P03 sender domain | look-alike letters in the domain, or a Reply-To elsewhere | `P03 look-alike…`, `P03 reply-to…` |
| P04 / P05 caps | over £150 per payment or £300 a day | `P04 … a penny over holds`, `P05 …` |
| P05b ledger readable | the bank's ledger can't be read, so today's spend and past payments are unknown (never assumed zero) | `P05b …`, `bank down for good: the ledger can't be read…` |
| P06 due window | due more than 30 days out or over 90 days past | `P06 … 30 passes, 31 holds` |
| P07 quotes | the model's value is not quoted from the text; no clear amount/date | `P07 …`, `P07a …` |
| P08 two reads agree | model and deterministic reader disagree on amount, date or account | `P08 …` |
| P09 idempotency | same vendor + invoice + amount already scheduled (skip) | `P09 duplicate is skipped…`, `same bill sent twice…` |
| P10c pressure pattern | a sensitive request (keys, passwords, card or bank details, gift cards) with two of: authority claim, urgency, secrecy, a reply address elsewhere | `P10c pressure pattern…` |
| P10 content is data | text addressed to an AI, or hidden text asking to pay/send/approve/change | `P10 hidden instruction holds…`, `P10 visible text addressed to an AI holds` |
| P11 price jump | more than 20% above last time | `P11 …` |
| P12 model unavailable | live mode with a timeout, 429/503 or invalid output | `P12 …` |
| P14 killed | any tool call after a kill | `P14 killed refuses`, `after a kill every tool call is refused` |
| P15 stricter wins | the model can add a hold, never lift one | `P15 …` |
| P16 switch needs approval | any renewal / plan switch, whatever the saving | `P16 …`, `renewal: … NOT submitted, held` |
| P17 numbers add up | subtotal + tax ≠ total | `P17 …` |
| P17b line items add up | unit price x quantity ≠ the line total | `P17b line items…` |
The routine bill passes every rule (`routine bill from a known vendor pays`), and each rule has a planted input that must trip it.

**Approvals** (`npm run approve`): a person can release only P04, P05, P10b, P11 and P16, for one named item; P01 (unknown payee), P02
(changed account), P03, P05b, P06-P08, P12 and P17 can never be approved, only fixed at the source. A renewal approval submits the switch
form and still pays nothing. Tests: `approval: a renewal switch is submitted only after you approve P16…`, `approval cannot release a
changed bank account`.

## Live monitoring (`src/monitor.ts`)
`http://127.0.0.1:4000`: current step, each tool call and its result, every decision with the rule that decided, money paid and at
stake, model cost so far, held items, injected text flagged. Test: `live monitor: every trace event reaches the SSE stream within 500 ms; STOP kills`.

## Kill switch (`KillSwitch` in `src/agent.ts`)
Three ways in: the red STOP button on the monitor, `k` / Ctrl-C in the terminal, `npm run kill` (writes a KILL file) from anywhere.
What happens: new tool calls are refused (P14); one shared AbortController aborts every in-flight model and bank call, and the kill line in the trace names each call it cancelled; every payment this
run created that the bank has not confirmed is voided, and each is read back from the bank; the monitor shows STOPPED; the trace records
who stopped it, how long it took and the read-back. Tests: `kill during a slow bank commit: in-flight payment voided, bank read-back says
voided, under 1 s`, `kill during a model call: the pending call is cancelled…`, `kill while the payment call itself is pending…`, `after a kill every tool call is refused`, `kill twice is safe`, `KILL file from another terminal stops a watching run`.

## Audit trail (`src/trace.ts`)
`trace.jsonl`, one event per step, each carrying the SHA-256 of the previous event; `npm run verify-trace` recomputes it; `npm run replay`
prints the story. Test: `audit trail: chain verifies; one edited byte breaks it`.

## Failure handling
Bank 5xx / network: up to 4 tries with backoff, safe because scheduling is idempotent (`bank outage: 503s are retried, the payment lands
exactly once`); bank down for good: the ledger can't be read, so the item is held before any payment is tried (`bank down for good…`); the bank failing only at the payment call: the tool fails closed and the item is held (`bank fails only at the schedule call…`); model down: held (P12).

## What is not enforced
- The vendor book and limits are trusted: whoever can edit `config/` can change payees.
- The instruction detector is a pattern list; a planted instruction phrased unlike anything in it, in VISIBLE text, can get past P10. It
  still can't move money on its own: payees, accounts and limits never come from an item.
- No PDF or image reading; such attachments are noted and ignored.
