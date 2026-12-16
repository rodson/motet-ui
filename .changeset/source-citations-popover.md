---
'motet-ui': minor
---

`ChatMessage` renders an interactive citation popover from a `sources` part.

- `ChatMessagePart` gains `{ type: 'sources'; sources: CitationSource[] }`, with `CitationSource = { id, title, url, favicon?, domain? }` exported from `motet-ui/ai`. An assistant message with sources shows an "N sources" trigger with a stacked favicon preview and a portalled, scrollable panel of titled links and domains. Escape closes it and returns focus to the trigger; an outside click or focus leaving the popover closes it without stealing focus; `streaming` holds it back. Opening it focuses the first source link.
- Only http(s) `url`s become links (`target="_blank"` + `rel="noreferrer noopener"`). A `favicon` is browser-loaded only when it is an http(s) URL, with `referrerPolicy="no-referrer"`; otherwise a domain-initial badge stands in. The library itself initiates no requests.
- The optional `motet-ui/ai-sdk` adapter now collects `source-url` parts into one deduplicated `sources` part, so hosts using the adapter get the citation UI without extra code.
