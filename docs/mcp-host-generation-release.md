# MCP host-side generation and paid image fallback

The remote connector supplies the Fixprom workflow, creative directives and JSON validation. The chat host writes ideas and storyboard JSON, reads its own attachments, and attempts native image generation. This does not change the Web Studio, direct Developer API, or local stdio connector. Host image support and quota are not reliably visible to MCP; the host should use its own observed result or a clear user report, not assume failure.

1. Publish the complete Image JSON, Video JSON, and per-image code before attempting native rendering. Stop at code if the host declines for safety, or reports an unknown failure. Do not repeat refused prompts or try another provider. If the native image quota is exhausted (quota_exhausted), image generation is unavailable or a non-policy technical error is confirmed, call `render_storyboard_image` with `stage: "offer"`, a concrete `hostStatus`, and the finished Image JSON. This is free and does not render.
2. Tell the user the requested render costs 15 Fixprom credits. Wait for explicit approval. If declined, keep the free JSON and prompts. No widget is needed.
3. On approval, call `stage: "confirm"` with the same render inputs, signed quote, and `acceptedCredits: 15`. Never retry after a network error without checking the balance and the first result.

A quote expires after five minutes, is bound to the account and render inputs, and can reserve credits only once. The gateway uses Fixprom's image API credentials and Terra for this route only. API render failure triggers an idempotent refund. An interrupted request whose credit outcome is unknown should be reconciled from the credit ledger before another render. The MCP host communicates the user decision; a signed quote does not independently prove what the chat host displayed.

## Release and checks

- Apply `20261219121000_mcp_paid_storyboard_render.sql` before enabling the paid path in production. If the RPC is missing or the reservation cannot be verified, the gateway does not call the image provider.
- Verify in connected ChatGPT and Claude sessions: normal generation makes no Fixprom AI calls, native quota exhaustion keeps the full text with an optional paid offer, a safety refusal is not rerouted, missing native capability can lead to an offer, no approval means no charge, and a successful confirmed render deducts exactly 15 credits. Test the paid path in a test environment before using production credits.
- CI must pass including the clean Supabase migration chain. Do not use a paid live render just to probe production health.
