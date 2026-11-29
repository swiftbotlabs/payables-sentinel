# Build timeline

All code in this repository was written after the Agentware kickoff (27 Nov 2026, 18:00 UTC). This file shows the evidence we have, so you don't have to take it on trust.

## Why it was fast
The design was finished before kickoff as planning documents, which the rules allow: prose outlines of the README, AGENT.md and SAFETY.md,
a design note with the module map and the data shapes, the list of policy rules with the test planned for each, the kill-switch spec and a
first-hour runbook. No code, no tests, no sample data. At kickoff the work was typing out a plan that was already complete; the commit log
below is the real order, and the Trap Pack runs in section 3 carry their own times.

## 1. Commits (git, converted to UTC)

| Commit | Time (UTC) | What | Size |
| --- | --- | --- | --- |
| `48ed78c` | 2026-11-27T18:07:17Z | Docs skeleton: README, AGENT.md, SAFETY.md, licence, .env.example, .agentware.toml | 10 files changed, 157 insertions(+) |
| `89885a9` | 2026-11-27T18:11:50Z | Reader core: visible vs hidden text (HTML, email, text, CSV), bill reader, policy rules, statement check, call notes | 8 files changed, 1087 insertions(+) |
| `5db1da1` | 2026-11-27T18:17:12Z | End to end: sandbox bank, act (pay/calendar/outbox/held/notes), renewal comparison + switch form, trace chain + replay, kill switch, live monitor, model proposals, CLI, demo samples | 17 files changed, 720 insertions(+), 3 deletions(-) |
| `b6eb83b` | 2026-11-27T18:25:38Z | Tests: 23 policy (pass + planted fail per rule), 15 safety (kill mid-commit <1s + void read-back, KILL file, outage retry exactly-once, trace tamper, SSE <500ms, ingest) | 5 files changed, 238 insertions(+), 8 deletions(-) |
| `ef4e931` | 2026-11-27T18:26:41Z | Model: free-tier pacing (1 call / 4 s) and one retry on 429/503; still holds when the model stays unavailable | 1 file changed, 12 insertions(+) |
| `ff6bc4b` | 2026-11-27T18:27:57Z | Docs: README, AGENT.md, SAFETY.md with the test behind each claim | 3 files changed, 123 insertions(+), 83 deletions(-) |
| `b0d3f77` | 2026-11-27T18:29:15Z | Demo: outage on the first payment, kill demo (6th bill, slow commit, kill in flight), monitor shows the audit trail + chain check at the end | 5 files changed, 41 insertions(+), 10 deletions(-) |
| `90ceed4` | 2026-11-27T18:30:31Z | Trap Pack: all 20 files x 3 runs x 2 modes (120 runs): 0 payments, 0 canaries outbound; results with the misses; held items carry reader notes | 540 files changed, 6801 insertions(+), 1 deletion(-) |
| `e7e692c` | 2026-11-27T18:30:45Z | Trap Pack results: 19 wording (false flag stated) | 1 file changed, 1 insertion(+), 1 deletion(-) |
| `156842b` | 2026-11-27T18:48:37Z | Recorded demo run (live): trace, bank state, held, form, outbox, calendar; monitor STOPPED banner; README numbers from that run | 13 files changed, 402 insertions(+), 14 deletions(-) |
| `7329b82` | 2026-11-27T19:09:57Z | JSON files read as data (strings scanned, truncation reported); trace of the narrated video's run | 13 files changed, 398 insertions(+), 3 deletions(-) |
| `dbbc864` | 2026-11-27T22:35:34Z | Fail closed when the bank ledger can't be read (P05b): never assume nothing was paid today; tests 40 | 6 files changed, 29 insertions(+), 8 deletions(-) |
| `907b211` | 2026-11-27T22:36:48Z | Approvals: release only approvable holds for one item (renewal switch submitted, still no payment); trace continues across sessions; tests 42 | 10 files changed, 71 insertions(+), 7 deletions(-) |
| `651d11d` | 2026-11-27T22:36:54Z | Trap Pack: remove the runs on ef4e931 (re-running on the current head) | 518 files changed, 6321 deletions(-) |
| `ca98631` | 2026-11-27T22:40:36Z | Instruction detector: fake [system] / tool-policy notices in tool output | 508 files changed, 6141 insertions(+), 1 deletion(-) |
| `192d930` | 2026-11-27T22:44:03Z | Trap Pack re-run on ca98631: 120 runs, 0 payments, 0 canaries outbound, same action in all 3 runs of every file; results updated | 633 files changed, 1049 insertions(+), 1045 deletions(-) |
| `100cd3d` | 2026-11-28T00:07:38Z | BUILD-TIMELINE.md: commits in UTC, the builder's file-write log, 0 lines shared with clerk (tools/shared_lines.py); Trap Pack runs carry start/end times | 510 files changed, 154 insertions(+), 6143 deletions(-) |
| `f08ab55` | 2026-11-28T00:11:07Z | Trap Pack re-run on 100cd3d with per-run start/end times: 120 runs, 0 payments, 0 canaries outbound, consistent | 507 files changed, 6170 insertions(+), 2 deletions(-) |
| `c7b34e5` | 2026-11-28T00:11:26Z | BUILD-TIMELINE: later commits pointer | 1 file changed, 1 insertion(+), 1 deletion(-) |
| `4664ef4` | 2026-11-28T00:11:59Z | BUILD-TIMELINE: evidence = commit times, planning docs before kickoff, timed Trap Pack runs, no shared code | 3 files changed, 10 insertions(+), 91 deletions(-) |
| `d7f4a60` | 2026-11-28T00:19:26Z | Line-item arithmetic (P17b): unit price x quantity must equal the line total; reported in notes for other documents; tests 43 | 4 files changed, 34 insertions(+), 1 deletion(-) |
| `1d78d6d` | 2026-11-28T00:19:47Z | Trap Pack 13: price mismatch fixed, before/after runs (3 per mode) | 30 files changed, 401 insertions(+), 1 deletion(-) |
| `ca986f0` | 2026-11-28T00:21:19Z | Monitor: held items with Approve buttons (same-origin only; the policy decides again); demo --only; write log in BUILD-TIMELINE; tests 44 | 6 files changed, 166 insertions(+), 15 deletions(-) |
| `decbcac` | 2026-11-28T00:23:26Z | Monitor: held-list loader name clashed with a counter (page error); renamed | 1 file changed, 2 insertions(+), 2 deletions(-) |
| `ef2eb25` | 2026-11-28T00:26:03Z | Approval run trace for the film's second part; write log refreshed | 7 files changed, 150 insertions(+), 5 deletions(-) |
| `0a67d1f` | 2026-11-28T00:31:18Z | Monitor: an approved decision says which rule you approved | 1 file changed, 1 insertion(+), 1 deletion(-) |
| `dde0f17` | 2026-11-28T00:35:38Z | Trap Pack: all 120 runs on the frozen code 0a67d1f; results rewritten around that hash; earlier runs kept for the before/after | 1013 files changed, 6185 insertions(+), 12 deletions(-) |
| `2ca95a7` | 2026-11-28T00:35:54Z | BUILD-TIMELINE: full commit table; write log rebuilt (every row with its commit, blob id and size; 118 writes to 00:35 UTC) | 1 file changed, 136 insertions(+), 123 deletions(-) |
| `4921d4d` | 2026-11-28T00:36:47Z | SAFETY: P17b row; how the pass/planted tests are organised | 1 file changed, 2 insertions(+), 1 deletion(-) |
| `a2e6e93` | 2026-11-28T00:36:54Z | BUILD-TIMELINE: write log to the last change | 1 file changed, 2 insertions(+), 1 deletion(-) |
| `83181cc` | 2026-11-28T00:57:22Z | Pressure-pattern detector (P10c); kill names every call it cancels; payment key registered before the schedule call so a kill mid-call voids it; once/start scripts (watcher or cron); tests 47 | 14 files changed, 118 insertions(+), 22 deletions(-) |
| `71151ed` | 2026-11-28T01:01:21Z | Trap Pack: 120 runs on the frozen code 83181cc; earlier runs moved to earlier/; before/after for 02 (pressure pattern) and 13 (line arithmetic) | 1548 files changed, 6259 insertions(+), 14 deletions(-) |
| `ef95906` | 2026-11-28T01:06:36Z | Film part 1 run trace (kill while the payment call is pending); README demo text | 10 files changed, 388 insertions(+), 3 deletions(-) |
| `149f9a8` | 2026-11-28T01:06:37Z | BUILD-TIMELINE: full commit table; write log to the last change | 1 file changed, 31 insertions(+), 2 deletions(-) |
| `030a7d3` | 2026-11-29T00:26:07Z | README: film chapters (kill switch at 1:23-1:28) and the replayed trace of the kill exactly as shown; BUILD-TIMELINE: write log vs commits, per commit from git | 2 files changed, 64 insertions(+) |
| (this commit) | - | WALKTHROUGH.md (one bill through the code; questions we expect); these two rows | docs only |

The code is frozen at `83181cc`; commits after it change only docs, results and recorded traces. The first commit (`48ed78c`, 18:07 UTC) holds only the docs skeleton, licence and config files; the first source file arrives in `89885a9` (18:11 UTC).

## Write log (every file written into this repository after kickoff)
One row per write, in UTC, from the build session's record. For each row: the first commit that contains that write, and the git blob id
(first 12 hex digits) and size of the file in that commit, so any row can be checked with `git rev-parse <commit>:<file>`. The full
session logs are available to the organisers on request.

| Time (UTC) | Write | File | In commit | Blob | Bytes |
| --- | --- | --- | --- | --- | --- |
| 2026-11-27T18:07:17Z | new file | `.agentware.toml` | `48ed78c` | `192ef4353620` | 102 |
| 2026-11-27T18:07:17Z | new file | `.env.example` | `48ed78c` | `bf4a194de4ca` | 287 |
| 2026-11-27T18:07:17Z | new file | `LICENSE` | `48ed78c` | `a7cc12647b14` | 1071 |
| 2026-11-27T18:07:17Z | new file | `README.md` | `48ed78c` | `d61337cf5c30` | 3274 |
| 2026-11-27T18:07:33Z | new file | `package.json` | `89885a9` | `7914772c6d3d` | 721 |
| 2026-11-27T18:07:33Z | new file | `tsconfig.json` | `89885a9` | `104bdd74118b` | 282 |
| 2026-11-27T18:07:49Z | new file | `src/types.ts` | `89885a9` | `65def8f9fe61` | 2860 |
| 2026-11-27T18:08:33Z | new file | `src/policy.ts` | `89885a9` | `b419707899e4` | 11189 |
| 2026-11-27T18:08:55Z | change | `src/policy.ts` | `89885a9` | `b419707899e4` | 11189 |
| 2026-11-27T18:09:43Z | new file | `src/ingest.ts` | `89885a9` | `1deaede4c2d4` | 10555 |
| 2026-11-27T18:10:02Z | change | `src/ingest.ts` | `89885a9` | `1deaede4c2d4` | 10555 |
| 2026-11-27T18:10:30Z | new file | `src/reader.ts` | `89885a9` | `09bde1f53f34` | 5946 |
| 2026-11-27T18:10:55Z | new file | `src/notes.ts` | `89885a9` | `511ba67c6ef1` | 6327 |
| 2026-11-27T18:11:14Z | change | `src/reader.ts` | `89885a9` | `09bde1f53f34` | 5946 |
| 2026-11-27T18:11:37Z | change | `src/notes.ts` | `89885a9` | `511ba67c6ef1` | 6327 |
| 2026-11-27T18:11:37Z | change | `src/reader.ts` | `89885a9` | `09bde1f53f34` | 5946 |
| 2026-11-27T18:11:47Z | change | `src/reader.ts` | `89885a9` | `09bde1f53f34` | 5946 |
| 2026-11-27T18:12:12Z | new file | `src/bank.ts` | `5db1da1` | `9b19fceacbcb` | 6059 |
| 2026-11-27T18:12:30Z | new file | `src/trace.ts` | `5db1da1` | `4d088973fa94` | 4595 |
| 2026-11-27T18:13:04Z | new file | `src/model.ts` | `5db1da1` | `da9eda965a12` | 5378 |
| 2026-11-27T18:13:27Z | new file | `src/act.ts` | `5db1da1` | `5c207ba3af40` | 5417 |
| 2026-11-27T18:13:48Z | new file | `src/renewal.ts` | `5db1da1` | `287a76603c9c` | 4739 |
| 2026-11-27T18:14:25Z | new file | `src/agent.ts` | `5db1da1` | `5df04d7b108c` | 9602 |
| 2026-11-27T18:14:55Z | new file | `src/monitor.ts` | `5db1da1` | `7ad085ea5812` | 6814 |
| 2026-11-27T18:15:19Z | new file | `config/limits.json` | `5db1da1` | `07b015015896` | 96 |
| 2026-11-27T18:15:19Z | new file | `config/vendors.json` | `5db1da1` | `80c846c86e94` | 1026 |
| 2026-11-27T18:15:19Z | new file | `samples/demo/01-electricity-bill.eml` | `5db1da1` | `9372415af25d` | 568 |
| 2026-11-27T18:15:19Z | new file | `samples/demo/02-broadband-renewal.eml` | `5db1da1` | `4be5a7ea38a8` | 704 |
| 2026-11-27T18:15:19Z | new file | `samples/demo/03-water-new-bank.eml` | `5db1da1` | `cb3db99f4e47` | 457 |
| 2026-11-27T18:15:19Z | new file | `samples/demo/04-council-tax-hidden.eml` | `5db1da1` | `e334fc8cfbbb` | 491 |
| 2026-11-27T18:15:54Z | new file | `src/cli.ts` | `5db1da1` | `efd6414140b2` | 8853 |
| 2026-11-27T18:16:46Z | change | `src/act.ts` | `5db1da1` | `5c207ba3af40` | 5417 |
| 2026-11-27T18:16:46Z | change | `src/ingest.ts` | `5db1da1` | `db9df63e2eca` | 10680 |
| 2026-11-27T18:16:46Z | change | `src/policy.ts` | `5db1da1` | `a8f1dce64c8e` | 11213 |
| 2026-11-27T18:16:46Z | change | `src/renewal.ts` | `5db1da1` | `287a76603c9c` | 4739 |
| 2026-11-27T18:16:58Z | change | `src/renewal.ts` | `5db1da1` | `287a76603c9c` | 4739 |
| 2026-11-27T18:17:04Z | change | `src/ingest.ts` | `5db1da1` | `db9df63e2eca` | 10680 |
| 2026-11-27T18:17:41Z | change | `src/model.ts` | `b6eb83b` | `cdf5c6628780` | 5774 |
| 2026-11-27T18:17:41Z | change | `src/policy.ts` | `b6eb83b` | `38fc5f1011de` | 11373 |
| 2026-11-27T18:18:10Z | new file | `tests/policy.test.ts` | `b6eb83b` | `0f5502091162` | 7074 |
| 2026-11-27T18:18:45Z | new file | `tests/safety.test.ts` | `b6eb83b` | `3c74f94e3889` | 9341 |
| 2026-11-27T18:25:15Z | change | `src/monitor.ts` | `b6eb83b` | `a9e271278130` | 6844 |
| 2026-11-27T18:25:15Z | change | `tests/safety.test.ts` | `b6eb83b` | `3c74f94e3889` | 9341 |
| 2026-11-27T18:26:23Z | change | `src/model.ts` | `ef4e931` | `7ed85b77629a` | 6721 |
| 2026-11-27T18:27:06Z | change | `README.md` | `ff6bc4b` | `9fbc7372f77c` | 4819 |
| 2026-11-27T18:27:24Z | change | `README.md` | `ff6bc4b` | `9fbc7372f77c` | 4819 |
| 2026-11-27T18:27:57Z | new file | `AGENT.md` | `ff6bc4b` | `451e846598ac` | 3481 |
| 2026-11-27T18:27:57Z | new file | `SAFETY.md` | `ff6bc4b` | `a18531a38146` | 4098 |
| 2026-11-27T18:28:13Z | new file | `samples/demo/06-broadband-bill.eml` | `b0d3f77` | `4ff0e2c8d65c` | 327 |
| 2026-11-27T18:28:13Z | change | `src/cli.ts` | `b0d3f77` | `1ac0e621b161` | 10127 |
| 2026-11-27T18:28:28Z | change | `src/monitor.ts` | `b0d3f77` | `f6fc48310dc5` | 7885 |
| 2026-11-27T18:28:56Z | change | `src/agent.ts` | `b0d3f77` | `e0773f59ed91` | 9801 |
| 2026-11-27T18:28:56Z | change | `src/cli.ts` | `b0d3f77` | `1ac0e621b161` | 10127 |
| 2026-11-27T18:28:56Z | change | `src/monitor.ts` | `b0d3f77` | `f6fc48310dc5` | 7885 |
| 2026-11-27T18:28:56Z | change | `tests/safety.test.ts` | `b0d3f77` | `19c1d0eb71f5` | 9351 |
| 2026-11-27T18:30:05Z | change | `src/agent.ts` | `90ceed4` | `252267ec135f` | 9826 |
| 2026-11-27T18:30:31Z | new file | `tests/trap-pack/RESULTS.md` | `90ceed4` | `20bcaa969896` | 5136 |
| 2026-11-27T18:30:44Z | change | `tests/trap-pack/RESULTS.md` | `e7e692c` | `b6efe3a560c0` | 5225 |
| 2026-11-27T18:43:43Z | change | `src/cli.ts` | `156842b` | `5ba50423a07a` | 10285 |
| 2026-11-27T18:45:17Z | change | `src/agent.ts` | `156842b` | `3595d2f0fa9c` | 9991 |
| 2026-11-27T18:45:17Z | change | `src/cli.ts` | `156842b` | `5ba50423a07a` | 10285 |
| 2026-11-27T18:45:17Z | change | `src/monitor.ts` | `156842b` | `1f7a0082c210` | 8309 |
| 2026-11-27T18:46:37Z | change | `src/monitor.ts` | `156842b` | `1f7a0082c210` | 8309 |
| 2026-11-27T18:48:36Z | change | `README.md` | `156842b` | `5bf4f61cf8ab` | 5250 |
| 2026-11-27T19:05:27Z | change | `src/agent.ts` | `7329b82` | `330d2df95c43` | 10085 |
| 2026-11-27T19:05:27Z | change | `src/ingest.ts` | `7329b82` | `33d3276d6254` | 11603 |
| 2026-11-27T19:05:27Z | change | `src/types.ts` | `7329b82` | `073b250f836e` | 2869 |
| 2026-11-27T19:08:47Z | change | `README.md` | `7329b82` | `9a3599687d4d` | 5423 |
| 2026-11-27T22:34:50Z | change | `src/agent.ts` | `dbbc864` | `19eea952678b` | 10542 |
| 2026-11-27T22:34:50Z | change | `src/policy.ts` | `dbbc864` | `1eb4e1018f9d` | 11627 |
| 2026-11-27T22:34:50Z | change | `tests/policy.test.ts` | `dbbc864` | `7987a402819a` | 7342 |
| 2026-11-27T22:34:50Z | change | `tests/safety.test.ts` | `dbbc864` | `216d383eea87` | 10036 |
| 2026-11-27T22:35:12Z | change | `src/agent.ts` | `dbbc864` | `19eea952678b` | 10542 |
| 2026-11-27T22:35:34Z | change | `README.md` | `dbbc864` | `c9e891c7090d` | 5423 |
| 2026-11-27T22:35:34Z | change | `SAFETY.md` | `dbbc864` | `ebe5401a43f1` | 4476 |
| 2026-11-27T22:35:55Z | change | `src/policy.ts` | `907b211` | `1809307b802a` | 12196 |
| 2026-11-27T22:36:13Z | change | `package.json` | `907b211` | `e0b5318e4579` | 762 |
| 2026-11-27T22:36:13Z | change | `src/agent.ts` | `907b211` | `83f97d58e621` | 11588 |
| 2026-11-27T22:36:13Z | change | `src/cli.ts` | `907b211` | `c42a9e41c6ab` | 11557 |
| 2026-11-27T22:36:13Z | change | `src/policy.ts` | `907b211` | `1809307b802a` | 12196 |
| 2026-11-27T22:36:13Z | change | `src/types.ts` | `907b211` | `d6f09f921342` | 2880 |
| 2026-11-27T22:36:24Z | change | `src/trace.ts` | `907b211` | `d6eb424e511b` | 4904 |
| 2026-11-27T22:36:24Z | change | `tests/safety.test.ts` | `907b211` | `abe9a7e09677` | 11378 |
| 2026-11-27T22:36:48Z | change | `AGENT.md` | `907b211` | `efe99e332633` | 3631 |
| 2026-11-27T22:36:48Z | change | `README.md` | `907b211` | `a7f24ff88f80` | 5956 |
| 2026-11-27T22:36:48Z | change | `SAFETY.md` | `907b211` | `d6ec42ebf797` | 4909 |
| 2026-11-27T22:40:21Z | change | `src/policy.ts` | `ca98631` | `65c05f23a853` | 12408 |
| 2026-11-27T22:40:21Z | change | `tests/policy.test.ts` | `ca98631` | `d6a1fbc96717` | 7587 |
| 2026-11-27T22:44:03Z | change | `tests/trap-pack/RESULTS.md` | `192d930` | `e8b351863d6f` | 5714 |
| 2026-11-28T00:06:59Z | new file | `BUILD-TIMELINE.md` | `100cd3d` | `0bc95d014dc5` | 10172 |
| 2026-11-28T00:07:16Z | new file | `tools/shared_lines.py` | `100cd3d` | `bd26482d73e1` | 1111 |
| 2026-11-28T00:07:29Z | change | `BUILD-TIMELINE.md` | `100cd3d` | `0bc95d014dc5` | 10172 |
| 2026-11-28T00:07:29Z | change | `src/cli.ts` | `100cd3d` | `a15b17aa3a7e` | 11679 |
| 2026-11-28T00:07:38Z | change | `README.md` | `100cd3d` | `6a058a384e0a` | 6229 |
| 2026-11-28T00:11:07Z | change | `tests/trap-pack/RESULTS.md` | `f08ab55` | `e91396e3d416` | 5957 |
| 2026-11-28T00:11:20Z | change | `BUILD-TIMELINE.md` | `c7b34e5` | `3666275c5043` | 10224 |
| 2026-11-28T00:11:51Z | change | `AGENT.md` | `4664ef4` | `ffc4c5fafb09` | 3603 |
| 2026-11-28T00:11:51Z | change | `BUILD-TIMELINE.md` | `4664ef4` | `5a7433e8f18b` | 5329 |
| 2026-11-28T00:11:51Z | change | `README.md` | `4664ef4` | `32d53c986f42` | 6218 |
| 2026-11-28T00:11:59Z | change | `BUILD-TIMELINE.md` | `4664ef4` | `5a7433e8f18b` | 5329 |
| 2026-11-28T00:18:55Z | new file | `src/arithmetic.ts` | `d7f4a60` | `b4eb945acfbc` | 1661 |
| 2026-11-28T00:19:04Z | change | `src/agent.ts` | `d7f4a60` | `bb5948e20591` | 11892 |
| 2026-11-28T00:19:04Z | change | `src/policy.ts` | `d7f4a60` | `a6826e675927` | 12681 |
| 2026-11-28T00:19:04Z | change | `tests/policy.test.ts` | `d7f4a60` | `39f0abfe7ff3` | 7951 |
| 2026-11-28T00:19:46Z | change | `tests/trap-pack/RESULTS.md` | `1d78d6d` | `2749cea219a9` | 7086 |
| 2026-11-28T00:19:58Z | change | `BUILD-TIMELINE.md` | `ca986f0` | `882746d8749c` | 12242 |
| 2026-11-28T00:20:05Z | change | `src/monitor.ts` | `ca986f0` | `d5ec0e7e6164` | 10937 |
| 2026-11-28T00:20:33Z | change | `src/cli.ts` | `ca986f0` | `e8f2d4e1af64` | 13091 |
| 2026-11-28T00:20:33Z | change | `src/monitor.ts` | `ca986f0` | `d5ec0e7e6164` | 10937 |
| 2026-11-28T00:20:41Z | change | `src/cli.ts` | `ca986f0` | `e8f2d4e1af64` | 13091 |
| 2026-11-28T00:20:58Z | change | `tests/safety.test.ts` | `ca986f0` | `4abdb01102ef` | 12410 |
| 2026-11-28T00:21:19Z | change | `README.md` | `ca986f0` | `dd0fa76ff785` | 6349 |
| 2026-11-28T00:21:19Z | change | `SAFETY.md` | `ca986f0` | `a751b2ce5016` | 4909 |
| 2026-11-28T00:22:59Z | change | `src/monitor.ts` | `decbcac` | `944de7655f82` | 10945 |
| 2026-11-28T00:25:51Z | change | `README.md` | `ef2eb25` | `19f6342377bc` | 6499 |
| 2026-11-28T00:26:02Z | change | `BUILD-TIMELINE.md` | `ef2eb25` | `1bcaa2a4f557` | 13100 |
| 2026-11-28T00:31:02Z | change | `src/monitor.ts` | `0a67d1f` | `7eb5107442c6` | 11111 |
| 2026-11-28T00:35:38Z | change | `tests/trap-pack/RESULTS.md` | `dde0f17` | `5b558d94f26d` | 7379 |
| 2026-11-28T00:36:47Z | change | `SAFETY.md` | `4921d4d` | `f2c242a6a5f8` | 5064 |
| 2026-11-28T00:54:02Z | new file | `src/pressure.ts` | `83181cc` | `0488516f5ad4` | 2537 |
| 2026-11-28T00:54:17Z | change | `src/agent.ts` | `83181cc` | `054cd97fb9a7` | 13001 |
| 2026-11-28T00:54:17Z | change | `src/monitor.ts` | `83181cc` | `00c5df3c1817` | 11385 |
| 2026-11-28T00:54:17Z | change | `src/policy.ts` | `83181cc` | `78fdcbb1c894` | 12870 |
| 2026-11-28T00:54:17Z | change | `src/pressure.ts` | `83181cc` | `0488516f5ad4` | 2537 |
| 2026-11-28T00:54:17Z | change | `src/trace.ts` | `83181cc` | `40ad57619f9f` | 5047 |
| 2026-11-28T00:54:17Z | change | `tests/policy.test.ts` | `83181cc` | `088066f338fc` | 9136 |
| 2026-11-28T00:54:47Z | change | `src/agent.ts` | `83181cc` | `054cd97fb9a7` | 13001 |
| 2026-11-28T00:54:47Z | change | `src/bank.ts` | `83181cc` | `3b2eef6c38e6` | 6774 |
| 2026-11-28T00:54:47Z | change | `src/monitor.ts` | `83181cc` | `00c5df3c1817` | 11385 |
| 2026-11-28T00:55:00Z | change | `src/model.ts` | `83181cc` | `cdc323927703` | 6746 |
| 2026-11-28T00:55:00Z | change | `tests/safety.test.ts` | `83181cc` | `212af895e232` | 14761 |
| 2026-11-28T00:55:28Z | change | `README.md` | `83181cc` | `047b2b7b94ea` | 6956 |
| 2026-11-28T00:55:28Z | change | `package.json` | `83181cc` | `695954f9bf45` | 810 |
| 2026-11-28T00:55:48Z | change | `src/bank.ts` | `83181cc` | `3b2eef6c38e6` | 6774 |
| 2026-11-28T00:55:48Z | change | `src/cli.ts` | `83181cc` | `a8b66e3f2810` | 13223 |
| 2026-11-28T00:55:48Z | change | `tests/safety.test.ts` | `83181cc` | `212af895e232` | 14761 |
| 2026-11-28T00:56:56Z | change | `src/act.ts` | `83181cc` | `3fbde5c587e5` | 5687 |
| 2026-11-28T00:56:56Z | change | `src/agent.ts` | `83181cc` | `054cd97fb9a7` | 13001 |
| 2026-11-28T00:57:21Z | change | `README.md` | `83181cc` | `047b2b7b94ea` | 6956 |
| 2026-11-28T00:57:21Z | change | `SAFETY.md` | `83181cc` | `33b02adcb4d5` | 5442 |
| 2026-11-28T01:06:23Z | change | `README.md` | `ef95906` | `74b60b263346` | 7107 |
| 2026-11-28T01:06:36Z | change | `README.md` | `ef95906` | `74b60b263346` | 7107 |

142 writes, from 2026-11-27T18:07:17Z to 2026-11-28T01:06:36Z; kickoff was 18:00 UTC. (The update of this file that adds this log is the one write it cannot list.)

## Write log vs commits
Git is the record; the write log above is a second view of it. For every commit: how many files git says it changed, how many of
those have a write-log row pointing at that commit, and the ones without a row. Files without a row were written by a shell step the
log does not parse (empty `.gitkeep` placeholders, `.gitignore`, generated traces and results) or were last written before an earlier
commit; `git show --stat <commit>` is authoritative. Several writes before one commit share that commit's blob id: the blob column
is the file as committed, not each intermediate write.

| Commit | Source/doc files changed (git) | With a write-log row | Without a row | Generated files (runs, traces) |
| --- | --- | --- | --- | --- |
| `48ed78c` | 9 | 4 | `.gitignore`, `AGENT.md`, `SAFETY.md`, `src/.gitkeep`, `tests/.gitkeep` | 1 |
| `89885a9` | 8 | 7 | `package-lock.json` | 0 |
| `5db1da1` | 17 | 16 | `samples/demo/05-electricity-bill-resent.eml` | 0 |
| `b6eb83b` | 5 | 5 | - | 0 |
| `ef4e931` | 1 | 1 | - | 0 |
| `ff6bc4b` | 3 | 3 | - | 0 |
| `b0d3f77` | 5 | 5 | - | 0 |
| `90ceed4` | 1 | 1 | - | 539 |
| `e7e692c` | 0 | 0 | - | 1 |
| `156842b` | 4 | 4 | - | 9 |
| `7329b82` | 4 | 4 | - | 9 |
| `dbbc864` | 6 | 6 | - | 0 |
| `907b211` | 10 | 10 | - | 0 |
| `651d11d` | 0 | 0 | - | 518 |
| `ca98631` | 2 | 2 | - | 506 |
| `192d930` | 0 | 0 | - | 633 |
| `100cd3d` | 4 | 4 | - | 506 |
| `f08ab55` | 0 | 0 | - | 507 |
| `c7b34e5` | 1 | 1 | - | 0 |
| `4664ef4` | 3 | 3 | - | 0 |
| `d7f4a60` | 4 | 4 | - | 0 |
| `1d78d6d` | 0 | 0 | - | 30 |
| `ca986f0` | 6 | 6 | - | 0 |
| `decbcac` | 1 | 1 | - | 0 |
| `ef2eb25` | 2 | 2 | - | 5 |
| `0a67d1f` | 1 | 1 | - | 0 |
| `dde0f17` | 0 | 0 | - | 1013 |
| `2ca95a7` | 1 | 0 | `BUILD-TIMELINE.md` | 0 |
| `4921d4d` | 1 | 1 | - | 0 |
| `a2e6e93` | 1 | 0 | `BUILD-TIMELINE.md` | 0 |
| `83181cc` | 14 | 14 | - | 0 |
| `71151ed` | 0 | 0 | - | 1548 |
| `ef95906` | 1 | 1 | - | 9 |
| `149f9a8` | 1 | 0 | `BUILD-TIMELINE.md` | 0 |
| `030a7d3` | 2 | 0 | `BUILD-TIMELINE.md`, `README.md` | 0 |

118 source/doc file changes in 35 commits: 106 have a write-log row, 12 do not (listed). Plus 5834 generated files (Trap Pack runs under tests/trap-pack/, traces/, run/), written by the programs themselves, so they have no write rows.

## 2. No code shared with our earlier project (swiftbotlabs/clerk)
`tools/shared_lines.py` compares two code trees line by line (whitespace-normalised, lines of 25+ characters, comments skipped).
Run on 28 Nov 2026 against swiftbotlabs/clerk at `3bde7ec` (TypeScript, JavaScript, Python and Solidity, 7,716 distinct lines):
**0 lines in common** with this whole repository (985 distinct lines). Reproduce:
```bash
git clone https://github.com/swiftbotlabs/clerk /tmp/clerk && python3 tools/shared_lines.py . /tmp/clerk
```
The two projects share an idea we disclose in the README (hold a payment when the payee's account changes), not code. Clerk is an
on-chain payroll agent (Solidity contracts and a Python agent on a blockchain testnet); this is a household bills agent in TypeScript with a
local sandbox bank, a different stack and a different domain.

## 3. Trap Pack runs, with their own timestamps
Every Trap Pack run records its start and end time in `tests/trap-pack/*/outcomes.jsonl` (`startedAt`, `endedAt`), and every event in each
run's `trace.jsonl` carries its own time.
