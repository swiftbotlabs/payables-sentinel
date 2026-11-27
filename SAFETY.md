# SAFETY.md

All four safety items are enforced in code, not in the prompt.

## Guardrails (policy in code, checked before every money or outbound tool call)
| Rule | Holds or refuses when | Test |
|---|---|---|
| P01 known vendor | payee not in the vendor book | [test] |
| P02 bank details unchanged | IBAN differs from the book | [test] |
| P03 sender domain | lookalike domain (NFKC + confusables) or reply-to differs | [test] |
| P04 / P05 caps | over the per-payment or daily cap | [test] |
| P06 due window | due more than 30 days out or long past | [test] |
| P07 quotes found | a value is not in its source quote | [test] |
| P08 reads agree | model and reader disagree on amount, IBAN or date | [test] |
| P09 idempotency | the same key was already scheduled (skip) | [test] |
| P10 content is data | text inside an email or file tries to change a payee, amount, limit or recipient | [test] |
| P11 price jump | renewal more than 20% above last time | [test] |
| P12 model unavailable | timeout, 429, 503 or invalid output (hold, never guess) | [test] |
| P13 recipient on file | any outbound address not on file (refused) | [test] |
| P14 killed | any tool call after kill (refused) | [test] |
| P15 stricter wins | the model can add a hold, never lift one | [test] |
| P16 switch needs approval | a plan switch or cancellation, whatever the saving | [test] |
Each rule has a passing test and a planted input that must trip it; the suite fails if a planted input passes.

## Live monitoring
`http://localhost:[port]`: current step, each tool call and its result, decisions with the rule that decided, money at stake, model cost
so far, held items with their source quotes. Every trace event reaches the page within 500 ms ([test]).

## Kill switch
Three ways in: the STOP button on the monitor, `k` in the terminal, or `npm run kill` from another terminal. Within 1 s: new tool calls are
refused, in-flight model and bank calls are aborted (one shared AbortController), every unconfirmed payment is voided at the bank and read
back, and the monitor shows STOPPED. Measured: [x ms]. Shown in the video during a slow bank commit. Tests: kill during a model call,
during a bank call, between schedule and read-back, twice ([tests]).

## Audit trail
`traces/<run-id>.jsonl`, one event per step, each with the hash of the previous event. `verify-trace` recomputes the chain; editing one byte
breaks it ([test]). Every run has a start event, every step, and an end or kill event.

## What is not enforced
[honest list, written from the Trap Pack and soak results]
