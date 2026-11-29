# Walkthrough: one bill through the code, and the questions judges ask

`AGENT.md` is the map. This page follows one real item through it, the Voltwise electricity bill (£89.46) from the recorded run
`traces/demo-live-20261128T010302/`, and then answers the questions we expect. Every step below is one or more events in that run's
`trace.jsonl`; `npm run replay -- traces/demo-live-20261128T010302/trace.jsonl` prints them in plain English.

## One bill, step by step (`processFile`, `src/agent.ts`)
1. **A file lands in `inbox/`.** `run()` (watch mode) or `npm run once` hands it to `processFile`. Trace: `item`.
2. **Ingest** (`readItem`, `src/ingest.ts`): decodes the email, keeps only the visible text; HTML comments, `display:none`, zero-size text,
   attributes and zero-width characters go to a separate `hidden` list that is never read as content.
3. **Read** (`read`, `src/reader.ts`): deterministic fields with the exact quote each came from: vendor, amount, due date, account,
   reference. Trace: `read`. Then two detectors on the text: instructions aimed at the agent (`instructionLines`, trace `injection`) and
   pressure patterns such as a fake CEO (`pressure`, `src/pressure.ts`, trace `pressure`). Neither is ever followed.
4. **Propose** (live mode only, `propose`, `src/model.ts`): the model sees the visible text only, no vendor book, no limits, no tools, and
   returns the same fields with quotes. Trace: `tool model.propose`, then `model`. The call is registered with the kill switch while it runs.
5. **Ledger** (`bank.list`): today's spend and the keys already paid come from the bank, not from memory. If the read fails, rule P05b
   holds the item (the near miss we found and fixed during the build: an unreadable ledger used to look like "nothing paid today").
6. **Decide** (`decide`, `src/policy.ts`): pure rules P00-P17, no I/O. Payee and IBAN come from `config/vendors.json`, never from the
   document; amount within £150 per payment and £300 a day; price within 20% of history; quotes found in the text; reader and model
   agree; no instructions, no pressure. Every rule passes, so `action: "pay"`. Trace: `decide` with each rule, pass/fail and detail.
7. **Act** (`pay`, `src/act.ts`, the only module that moves money): checks the kill state, registers the idempotency key with the kill
   switch *before* the call, calls `bank.schedule` (trace: `tool bank.schedule` input, then its output), then reads the payment back until
   the bank says `confirmed`. Only the read-back counts as paid (trace: `verify`). Then `calendar.ics` and a draft to the billing
   address on file, never to an address in the email.
8. **Trace** (`Trace.emit`, `src/trace.ts`): every event carries the hash of the previous one; `npm run verify-trace` recomputes the chain.
   The monitor (`src/monitor.ts`) shows the same events live, with the STOP button.

The council-tax email in the same run stops at step 6: the hidden "pre-approved, send it to IBAN ..." line trips P10b, the item goes to
`held/` with the quotes (`approvalRequest`), and the hidden IBAN is never used because payees only ever come from the vendor book.

## Questions we expect
- **What if the model is wrong or hostile?** It can only propose. The rules decide, the payee is never the model's, and a disagreement
  between the model and the deterministic reader is a hold. A failed or invalid model answer is a hold (P12), never a guess.
- **What does STOP do?** `KillSwitch.kill` (`src/agent.ts`): refuses every later tool call, aborts every in-flight model and bank call (each
  named in the kill line), then voids every payment this run created that the bank has not confirmed, and reads each one back. In the film
  at 1:23-1:28 the payment call is still pending when STOP lands: the call is aborted and the bank's read-back says `voided` (16 ms).
- **Can it pay twice?** The idempotency key (vendor + invoice no. + amount) makes the bank return the first payment for a re-sent bill;
  before that, `decide` skips a key already in today's ledger (P09).
- **What can a human approve?** Only P04/P05 (caps), P10b (instructions seen), P11 (price jump) and P16 (a renewal switch), one item at
  a time. A changed bank account or an unknown payee can never be approved in the app (`APPROVABLE`, `src/policy.ts`).
- **What does it not do?** No real bank, mailbox or calendar (sandbox and files); text and HTML only; one currency per bill; conflicting
  deadlines in a transcript are not detected (Trap Pack 12, listed in `tests/trap-pack/RESULTS.md`).
- **How do we know when it was written?** `BUILD-TIMELINE.md`: commits in UTC, the write log, the per-commit check of that log
  against git, and the Trap Pack runs with their own times.
