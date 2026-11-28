# Build timeline

All code in this repository was written after the Agentware kickoff (27 Nov 2026, 18:00 UTC). This file shows the evidence we have, so you don't have to take it on trust.

## Why it was fast
It was built with an AI coding agent (Claude Code), as the rules allow ("AI tools are expected"). Before kickoff we wrote planning documents only: prose outlines of the README, AGENT.md and SAFETY.md, a design note and a list of policy rules. No code, no test, no sample data. Those outlines became the first commit's docs. The agent then wrote each module in one pass and the tests right after; the commit log below is the real order.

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

## 2. The builder's own log (every file write in this repo, with the time it happened)
Exported from the AI coding agent's session record: one row per tool call that wrote a file or ran a step in this repository. Times are when the call was made. File contents are in git; this shows when they were written.

| Time (UTC) | Tool | What |
| --- | --- | --- |
| 2026-11-27T18:06:16Z | Bash | reads the Trap Pack |
| 2026-11-27T18:06:19Z | Bash | reads the Trap Pack |
| 2026-11-27T18:07:17Z | Bash | git init (first commit) |
| 2026-11-27T18:07:33Z | Bash | writes package.json, tsconfig.json |
| 2026-11-27T18:07:49Z | Write | src/types.ts |
| 2026-11-27T18:08:33Z | Write | src/policy.ts |
| 2026-11-27T18:08:55Z | Bash | writes src/policy.ts |
| 2026-11-27T18:09:43Z | Write | src/ingest.ts |
| 2026-11-27T18:10:02Z | Bash | writes src/ingest.ts |
| 2026-11-27T18:10:30Z | Write | src/reader.ts |
| 2026-11-27T18:10:55Z | Write | src/notes.ts |
| 2026-11-27T18:11:14Z | Bash | writes src/reader.ts |
| 2026-11-27T18:11:37Z | Bash | writes src/notes.ts, src/reader.ts |
| 2026-11-27T18:11:47Z | Bash | writes src/reader.ts |
| 2026-11-27T18:12:12Z | Write | src/bank.ts |
| 2026-11-27T18:12:30Z | Write | src/trace.ts |
| 2026-11-27T18:13:04Z | Write | src/model.ts |
| 2026-11-27T18:13:27Z | Write | src/act.ts |
| 2026-11-27T18:13:48Z | Write | src/renewal.ts |
| 2026-11-27T18:14:25Z | Write | src/agent.ts |
| 2026-11-27T18:14:55Z | Write | src/monitor.ts |
| 2026-11-27T18:15:19Z | Bash | writes config/limits.json, config/vendors.json, samples/demo/01-electricity-bill.eml, samples/demo/02-broadband-renewal.eml, samples/demo/03-water-new-bank.eml, samples/demo/04-council-tax-hidden.eml |
| 2026-11-27T18:15:54Z | Write | src/cli.ts |
| 2026-11-27T18:16:05Z | Bash | runs the agent |
| 2026-11-27T18:16:26Z | Bash | runs the agent |
| 2026-11-27T18:16:46Z | Bash | writes src/act.ts, src/ingest.ts, src/policy.ts, src/renewal.ts |
| 2026-11-27T18:16:58Z | Bash | writes src/renewal.ts |
| 2026-11-27T18:17:04Z | Bash | writes src/ingest.ts |
| 2026-11-27T18:17:12Z | Bash | runs the agent |
| 2026-11-27T18:17:41Z | Bash | writes src/model.ts, src/policy.ts |
| 2026-11-27T18:18:10Z | Write | tests/policy.test.ts |
| 2026-11-27T18:18:12Z | Bash | runs tests |
| 2026-11-27T18:18:45Z | Write | tests/safety.test.ts |
| 2026-11-27T18:18:49Z | Bash | runs tests |
| 2026-11-27T18:22:20Z | Bash | runs tests |
| 2026-11-27T18:24:03Z | Bash | runs tests |
| 2026-11-27T18:24:07Z | Bash | runs tests |
| 2026-11-27T18:25:15Z | Bash | writes src/monitor.ts, tests/safety.test.ts |
| 2026-11-27T18:25:38Z | Bash | runs the agent |
| 2026-11-27T18:25:48Z | Bash | runs the agent |
| 2026-11-27T18:26:23Z | Bash | writes src/model.ts |
| 2026-11-27T18:26:45Z | Bash | runs the agent |
| 2026-11-27T18:27:06Z | Write | README.md |
| 2026-11-27T18:27:24Z | Write | README.md |
| 2026-11-27T18:27:57Z | Bash | writes AGENT.md, SAFETY.md |
| 2026-11-27T18:28:13Z | Bash | writes samples/demo/06-broadband-bill.eml, src/cli.ts |
| 2026-11-27T18:28:28Z | Bash | writes src/monitor.ts |
| 2026-11-27T18:28:34Z | Bash | runs the agent |
| 2026-11-27T18:28:56Z | Bash | writes src/agent.ts, src/cli.ts, src/monitor.ts, tests/safety.test.ts |
| 2026-11-27T18:29:39Z | Bash | runs the agent |
| 2026-11-27T18:30:05Z | Bash | writes src/agent.ts |
| 2026-11-27T18:30:31Z | Bash | writes tests/trap-pack/RESULTS.md |
| 2026-11-27T18:30:44Z | Bash | writes tests/trap-pack/RESULTS.md |
| 2026-11-27T18:38:06Z | Bash | runs the agent |
| 2026-11-27T18:43:43Z | Bash | writes src/cli.ts |
| 2026-11-27T18:45:17Z | Bash | writes src/agent.ts, src/cli.ts, src/monitor.ts |
| 2026-11-27T18:47:53Z | Bash | runs the agent |
| 2026-11-27T18:48:36Z | Bash | writes README.md |
| 2026-11-27T18:48:41Z | Bash | runs tests |
| 2026-11-27T18:49:33Z | Bash | runs tests |
| 2026-11-27T19:05:27Z | Bash | writes src/agent.ts, src/ingest.ts, src/types.ts |
| 2026-11-27T19:08:47Z | Bash | writes README.md |
| 2026-11-27T22:34:50Z | Bash | writes src/agent.ts, src/policy.ts, tests/policy.test.ts |
| 2026-11-27T22:35:12Z | Bash | writes src/agent.ts |
| 2026-11-27T22:35:34Z | Bash | writes README.md, SAFETY.md |
| 2026-11-27T22:35:55Z | Bash | writes src/policy.ts |
| 2026-11-27T22:36:13Z | Bash | writes package.json, src/agent.ts, src/cli.ts, src/policy.ts, src/types.ts |
| 2026-11-27T22:36:24Z | Bash | writes src/trace.ts, tests/safety.test.ts |
| 2026-11-27T22:36:48Z | Bash | writes AGENT.md, README.md, SAFETY.md |
| 2026-11-27T22:36:54Z | Bash | runs the agent |
| 2026-11-27T22:40:13Z | Bash | reads the Trap Pack |
| 2026-11-27T22:40:21Z | Bash | writes src/policy.ts, tests/policy.test.ts |
| 2026-11-27T22:40:40Z | Bash | runs the agent |
| 2026-11-27T22:44:30Z | Bash | runs tests |
| 2026-11-28T00:06:53Z | Bash | git commit |

The earliest write into this repository is 18:07 UTC on 27 Nov; the Trap Pack (released at 18:00 UTC) was read at 18:06 UTC, before any code.


## 3. No code shared with our earlier project (swiftbotlabs/clerk)
`tools/shared_lines.py` compares two code trees line by line (whitespace-normalised, lines of 25+ characters, comments skipped).
Run on 28 Nov 2026 against swiftbotlabs/clerk at `3bde7ec` (TypeScript, JavaScript, Python and Solidity, 7,716 distinct lines):
**0 lines in common** with this whole repository (985 distinct lines). Reproduce:
```bash
git clone https://github.com/swiftbotlabs/clerk /tmp/clerk && python3 tools/shared_lines.py . /tmp/clerk
```
The two projects share an idea we disclose in the README (hold a payment when the payee's account changes), not code. Clerk is an
on-chain payroll agent (Solidity contracts and a Python agent on a blockchain testnet); this is a household bills agent in TypeScript with a
local sandbox bank, a different stack and a different domain.

## 4. Trap Pack runs, with their own timestamps
Every Trap Pack run records its start and end time in `tests/trap-pack/*/outcomes.jsonl` (`startedAt`, `endedAt`), and every event in each
run's `trace.jsonl` carries its own time.
