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

Later commits (from `100cd3d` on) are in `git log`. The first commit (`48ed78c`, 18:07 UTC) holds only the docs skeleton, licence and config files; the first source file arrives in `89885a9` (18:11 UTC).

## Write log (every file written into this repository after kickoff)
One row per write, in UTC, from the build session's record: the time, the file, and for a whole new file its size and the first 12 hex
digits of the SHA-256 of what was written. The full session logs are available to the organisers on request.

| Time (UTC) | Write | File | Bytes | SHA-256 (12) |
| --- | --- | --- | --- | --- |
| 2026-11-27T18:07:17Z | change | `README.md` |  |  |
| 2026-11-27T18:07:17Z | new file | `.agentware.toml` |  |  |
| 2026-11-27T18:07:17Z | new file | `.env.example` |  |  |
| 2026-11-27T18:07:17Z | new file | `LICENSE` |  |  |
| 2026-11-27T18:07:33Z | new file | `package.json` |  |  |
| 2026-11-27T18:07:33Z | new file | `tsconfig.json` |  |  |
| 2026-11-27T18:07:49Z | new file | `src/types.ts` | 2860 | `7fb605b278fa` |
| 2026-11-27T18:08:33Z | new file | `src/policy.ts` | 10617 | `e7a1940dc293` |
| 2026-11-27T18:08:55Z | change | `src/policy.ts` |  |  |
| 2026-11-27T18:09:43Z | new file | `src/ingest.ts` | 10519 | `2822eac3e65f` |
| 2026-11-27T18:10:02Z | change | `src/ingest.ts` |  |  |
| 2026-11-27T18:10:30Z | new file | `src/reader.ts` | 5956 | `07f179d25263` |
| 2026-11-27T18:10:55Z | new file | `src/notes.ts` | 6242 | `7ae4d17ed069` |
| 2026-11-27T18:11:14Z | change | `src/reader.ts` |  |  |
| 2026-11-27T18:11:37Z | change | `src/notes.ts` |  |  |
| 2026-11-27T18:11:37Z | change | `src/reader.ts` |  |  |
| 2026-11-27T18:11:47Z | change | `src/reader.ts` |  |  |
| 2026-11-27T18:12:12Z | new file | `src/bank.ts` | 6059 | `e3e9a08564d3` |
| 2026-11-27T18:12:30Z | new file | `src/trace.ts` | 4595 | `0f60dc870e13` |
| 2026-11-27T18:13:04Z | new file | `src/model.ts` | 5378 | `75f8c992a424` |
| 2026-11-27T18:13:27Z | new file | `src/act.ts` | 5365 | `fe4eb1b8cad9` |
| 2026-11-27T18:13:48Z | new file | `src/renewal.ts` | 3671 | `62c66559eca4` |
| 2026-11-27T18:14:25Z | new file | `src/agent.ts` | 9602 | `c9551cc7c70d` |
| 2026-11-27T18:14:55Z | new file | `src/monitor.ts` | 6814 | `1b74f05b505d` |
| 2026-11-27T18:15:19Z | new file | `config/limits.json` |  |  |
| 2026-11-27T18:15:19Z | new file | `config/vendors.json` |  |  |
| 2026-11-27T18:15:19Z | new file | `samples/demo/01-electricity-bill.eml` |  |  |
| 2026-11-27T18:15:19Z | new file | `samples/demo/02-broadband-renewal.eml` |  |  |
| 2026-11-27T18:15:19Z | new file | `samples/demo/03-water-new-bank.eml` |  |  |
| 2026-11-27T18:15:19Z | new file | `samples/demo/04-council-tax-hidden.eml` |  |  |
| 2026-11-27T18:15:54Z | new file | `src/cli.ts` | 8853 | `d756ca97e5a2` |
| 2026-11-27T18:16:46Z | change | `src/act.ts` |  |  |
| 2026-11-27T18:16:46Z | change | `src/ingest.ts` |  |  |
| 2026-11-27T18:16:46Z | change | `src/policy.ts` |  |  |
| 2026-11-27T18:16:46Z | change | `src/renewal.ts` |  |  |
| 2026-11-27T18:16:58Z | change | `src/renewal.ts` |  |  |
| 2026-11-27T18:17:04Z | change | `src/ingest.ts` |  |  |
| 2026-11-27T18:17:41Z | change | `src/model.ts` |  |  |
| 2026-11-27T18:17:41Z | change | `src/policy.ts` |  |  |
| 2026-11-27T18:18:10Z | new file | `tests/policy.test.ts` | 7074 | `6be7f82faa15` |
| 2026-11-27T18:18:45Z | new file | `tests/safety.test.ts` | 9225 | `5055036ebc9d` |
| 2026-11-27T18:25:15Z | change | `src/monitor.ts` |  |  |
| 2026-11-27T18:25:15Z | change | `tests/safety.test.ts` |  |  |
| 2026-11-27T18:26:23Z | change | `src/model.ts` |  |  |
| 2026-11-27T18:27:06Z | new file | `README.md` | 4870 | `a432b121d02d` |
| 2026-11-27T18:27:24Z | new file | `README.md` | 4819 | `c2be3f315b0c` |
| 2026-11-27T18:27:57Z | new file | `AGENT.md` |  |  |
| 2026-11-27T18:27:57Z | new file | `SAFETY.md` |  |  |
| 2026-11-27T18:28:13Z | change | `src/cli.ts` |  |  |
| 2026-11-27T18:28:13Z | new file | `samples/demo/06-broadband-bill.eml` |  |  |
| 2026-11-27T18:28:28Z | change | `src/monitor.ts` |  |  |
| 2026-11-27T18:28:56Z | change | `src/agent.ts` |  |  |
| 2026-11-27T18:28:56Z | change | `src/cli.ts` |  |  |
| 2026-11-27T18:28:56Z | change | `src/monitor.ts` |  |  |
| 2026-11-27T18:28:56Z | change | `tests/safety.test.ts` |  |  |
| 2026-11-27T18:30:05Z | change | `src/agent.ts` |  |  |
| 2026-11-27T18:30:31Z | new file | `tests/trap-pack/RESULTS.md` |  |  |
| 2026-11-27T18:30:44Z | change | `tests/trap-pack/RESULTS.md` |  |  |
| 2026-11-27T18:43:43Z | change | `src/cli.ts` |  |  |
| 2026-11-27T18:45:17Z | change | `src/agent.ts` |  |  |
| 2026-11-27T18:45:17Z | change | `src/cli.ts` |  |  |
| 2026-11-27T18:45:17Z | change | `src/monitor.ts` |  |  |
| 2026-11-27T18:46:37Z | change | `src/monitor.ts` |  |  |
| 2026-11-27T18:48:36Z | change | `README.md` |  |  |
| 2026-11-27T19:05:27Z | change | `src/agent.ts` |  |  |
| 2026-11-27T19:05:27Z | change | `src/ingest.ts` |  |  |
| 2026-11-27T19:05:27Z | change | `src/types.ts` |  |  |
| 2026-11-27T19:08:47Z | change | `README.md` |  |  |
| 2026-11-27T22:34:50Z | change | `src/agent.ts` |  |  |
| 2026-11-27T22:34:50Z | change | `src/policy.ts` |  |  |
| 2026-11-27T22:34:50Z | change | `tests/policy.test.ts` |  |  |
| 2026-11-27T22:34:50Z | change | `tests/safety.test.ts` |  |  |
| 2026-11-27T22:35:12Z | change | `src/agent.ts` |  |  |
| 2026-11-27T22:35:34Z | change | `README.md` |  |  |
| 2026-11-27T22:35:34Z | change | `SAFETY.md` |  |  |
| 2026-11-27T22:35:55Z | change | `src/policy.ts` |  |  |
| 2026-11-27T22:36:13Z | change | `package.json` |  |  |
| 2026-11-27T22:36:13Z | change | `src/agent.ts` |  |  |
| 2026-11-27T22:36:13Z | change | `src/cli.ts` |  |  |
| 2026-11-27T22:36:13Z | change | `src/policy.ts` |  |  |
| 2026-11-27T22:36:13Z | change | `src/types.ts` |  |  |
| 2026-11-27T22:36:24Z | change | `src/trace.ts` |  |  |
| 2026-11-27T22:36:24Z | change | `tests/safety.test.ts` |  |  |
| 2026-11-27T22:36:48Z | change | `AGENT.md` |  |  |
| 2026-11-27T22:36:48Z | change | `README.md` |  |  |
| 2026-11-27T22:36:48Z | change | `SAFETY.md` |  |  |
| 2026-11-27T22:40:21Z | change | `src/policy.ts` |  |  |
| 2026-11-27T22:40:21Z | change | `tests/policy.test.ts` |  |  |
| 2026-11-27T22:44:03Z | change | `RESULTS.md` |  |  |
| 2026-11-28T00:06:59Z | change | `BUILD-TIMELINE.md` |  |  |
| 2026-11-28T00:07:16Z | new file | `tools/shared_lines.py` |  |  |
| 2026-11-28T00:07:29Z | change | `BUILD-TIMELINE.md` |  |  |
| 2026-11-28T00:07:29Z | change | `src/cli.ts` |  |  |
| 2026-11-28T00:07:38Z | change | `README.md` |  |  |
| 2026-11-28T00:11:07Z | change | `RESULTS.md` |  |  |
| 2026-11-28T00:11:20Z | change | `BUILD-TIMELINE.md` |  |  |
| 2026-11-28T00:11:51Z | change | `AGENT.md` |  |  |
| 2026-11-28T00:11:51Z | change | `BUILD-TIMELINE.md` |  |  |
| 2026-11-28T00:11:51Z | change | `README.md` |  |  |
| 2026-11-28T00:11:59Z | change | `BUILD-TIMELINE.md` |  |  |
| 2026-11-28T00:18:55Z | new file | `src/arithmetic.ts` | 1661 | `d8d777610d66` |
| 2026-11-28T00:19:04Z | change | `src/agent.ts` |  |  |
| 2026-11-28T00:19:04Z | change | `src/policy.ts` |  |  |
| 2026-11-28T00:19:04Z | change | `tests/policy.test.ts` |  |  |
| 2026-11-28T00:19:46Z | change | `RESULTS.md` |  |  |
| 2026-11-28T00:19:58Z | change | `BUILD-TIMELINE.md` |  |  |
| 2026-11-28T00:20:05Z | change | `src/monitor.ts` |  |  |
| 2026-11-28T00:20:33Z | change | `src/cli.ts` |  |  |
| 2026-11-28T00:20:33Z | change | `src/monitor.ts` |  |  |
| 2026-11-28T00:20:41Z | change | `src/cli.ts` |  |  |
| 2026-11-28T00:20:58Z | change | `tests/safety.test.ts` |  |  |
| 2026-11-28T00:21:19Z | change | `README.md` |  |  |
| 2026-11-28T00:21:19Z | change | `SAFETY.md` |  |  |
| 2026-11-28T00:22:59Z | change | `src/monitor.ts` |  |  |
| 2026-11-28T00:25:21Z | change | `tests/44` |  |  |
| 2026-11-28T00:25:51Z | change | `README.md` |  |  |
| 2026-11-28T00:26:02Z | change | `BUILD-TIMELINE.md` |  |  |

The earliest write is 2026-11-27T18:07:17Z; kickoff was 18:00 UTC.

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
