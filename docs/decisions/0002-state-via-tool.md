# 0002 · Tutor state via a tool call, not parsed text

**Decision:** the tutor calls `update_state` (JSON schema `STATE_SCHEMA`) once per turn. The route appends `@@STATE {json}` to the text stream so the client keeps one format.
**Why:** free-text JSON after the message broke on LaTeX escapes and long SVGs. A tool call is schema-checked by the provider. The loop stops at that call (`hasToolCall('update_state')`), so nothing leaks after it.
**Fallback:** the client still parses `@@STATE` if a model writes it as text.
