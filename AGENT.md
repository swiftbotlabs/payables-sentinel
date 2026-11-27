# AGENT.md

**Track:** Life Admin. **Trigger:** a file lands in `inbox/` (`.eml`, with PDF or text attachments; also `.html` pages and `.txt`/`.vtt`
transcripts). **Result:** paid, held or skipped, with the bank's own read-back, a calendar entry and an outbox draft where they apply.

## Loop (one item at a time)
ingest -> extract text (PDF, HTML stripped to text, links never followed) -> read (deterministic reader) + propose (model, live mode) ->
validate (schema, every value re-found in the source quote, the two reads agree) -> match vendor -> policy (P01-P16) -> act (policy asked
again right before each tool) -> verify (bank read-back) -> trace.

## Models
- Live: [gemini-3.5-flash-lite] via Google's OpenAI-compatible endpoint, JSON output, temperature 0. Free tier is enough for the demo.
- The model proposes fields and an action with quotes. It never calls a tool. Its proposal can only make the decision stricter (P15).
- No-model: a deterministic reader with the same output shape, for judges without a key.
- Built with AI coding tools (disclosed in the README).

## Tools and permissions
| Tool | Permission | Notes |
|---|---|---|
| `inbox.read` | read | inbox folder only |
| `pdf.text`, `html.text` | read | no network; links are not followed |
| `vendors.lookup` | read | vendor book file |
| `bank.schedule` | money | sandbox bank; idempotency key = vendor + invoice no. + amount; only `act` may call it |
| `bank.status` | read | the only source of truth for "paid" |
| `bank.void` | money | only the kill switch calls it |
| `calendar.add` | write-local | ICS file |
| `outbox.write` | outbound (local folder) | recipient must be the vendor's billing address on file |
| `approvals.request` | write-local | signed approval id per held item |

## Boundaries a reviewer can check by grep
Only `src/act` imports bank, outbox and calendar. Only `src/kill` calls `bank.void`. The model module imports no limits.
