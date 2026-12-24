---
'motet-ui': minor
---

`ChatMessage` renders in-run user messages as `interjection` parts, and the AI SDK adapter maps `steering-message` parts to them.

- `ChatMessagePart` adds `{ type: 'interjection', id, text, state: 'queued' | 'delivered' }`. In an assistant turn it renders as a right-aligned user-style bubble with plain text (line breaks kept; never Markdown or HTML) and `data-mt-interjection-state`. It stays visible while `streaming`, and the Copy action skips it, so an interjection-only turn has no action bar.
- `MotetPartRules` adds `interjection(part)`, called for each `steering-message` part. Returning `undefined` skips it, and only the `interjection` branch of the returned part is drawn. Without a rule, the steering message's non-empty text parts become one `delivered` interjection; non-text content is dropped, a missing or malformed id becomes a stable `interjection-<partIndex>` id, and duplicate ids keep the first.
- Interjections are emitted after `file`, `plan` and `artifact` and before `process`: `file` → `plan` → `artifact` → `interjection` → `process` → `text` → `sources`.
