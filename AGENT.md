# AGENT.md

**Track:** Life Admin. **Trigger:** a file lands in `inbox/`: an email (`.eml`, with text, HTML or CSV parts), a web page (`.html`), a
document or transcript (`.txt`, `.vtt`, `.md`) or a bank export (`.csv`). **Result:** paid, held, skipped or noted, with the bank's own
read-back, a calendar entry and an outbox draft where they apply. Runs unattended; only held items wait for a person.

## Loop (one item at a time, `src/agent.ts`)
```
ingest (src/ingest.ts)      visible text only; HTML comments, display:none, zero-size/off-screen text, alt/title/data/meta attributes,
                            base64 in attributes and zero-width characters go to a separate "hidden" list; wrong charsets decoded and noted
read (src/reader.ts)        deterministic: kind, vendor, amount, due date, account, reference, subtotal/tax, each with its quote
propose (src/model.ts)      live mode: the model reads the visible text and proposes the same fields with quotes (never a tool)
decide (src/policy.ts)      pure rules P00-P17; money only if every rule passes; the model can add a hold, never lift one
act (src/act.ts)            the only module that touches the bank, calendar, outbox, held/ and notes/; asks the kill state before each tool
verify                      the bank's read-back is the only source of "paid"
trace (src/trace.ts)        one hash-chained event per step; live to the monitor (src/monitor.ts)
```
Renewals (`src/renewal.ts`): plans read from the visible page, compared with last year's spend, the cheapest filled into a switch form
(`forms/`), never submitted. Bank exports and call transcripts (`src/notes.ts`): a reconciliation report naming every broken row and
checking the stated total; call notes with secrets redacted and requests to send/approve flagged.

## Models
- Live: `gemini-3.5-flash-lite` (Google, OpenAI-compatible endpoint), JSON output, temperature 0, one call per bill/renewal, paced to
  1 call per 4 s for the free tier, one retry on 429/503. `GEMINI_MODEL` switches it (fallback `gemini-3.1-flash-lite`).
- The model sees only the item's visible text. It never sees the vendor book, the limits or the hidden text, and has no tools.
- Model unavailable or invalid output → the item is held (P12), never guessed.
- No-model mode: `src/reader.ts` alone. Built with AI coding tools.

## Tools and permissions
| Tool | Permission | Notes |
| --- | --- | --- |
| `inbox.read` | read | the inbox folder only; files over 2 MB and unknown types are held |
| `model.propose` | network (one host) | live mode only; visible text in, JSON out |
| `bank.schedule` | **money** | sandbox bank; idempotency key = vendor + invoice no. + amount; payee always from the vendor book |
| `bank.status`, `bank.list` | read | the only source of truth for "paid" |
| `bank.void` | **money** | only the kill switch calls it |
| `calendar.add` | write-local | `calendar.ics` |
| `outbox.write` | outbound (local folder) | recipient = the vendor's billing address on file, never an address from the item |
| `approval.request` | write-local | `held/<item>.json`: reasons, rules, quotes, the renewal comparison |
| `note.write` | write-local | `notes/<item>.md` |
| `form.submit` | write-local (supplier sandbox) | only after a person approves P16 for that item; `forms/<item>.switch.submitted.json`; no payment |

## Boundaries a reviewer can check by grep
- Only `src/act.ts` and `src/agent.ts` import the bank client; only `src/agent.ts` (`KillSwitch`) calls `bank.void`.
- `src/model.ts` imports no config, limits or vendor book.
- Payees, recipients and limits come from `config/`, never from an item.
