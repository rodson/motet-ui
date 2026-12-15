---
'motet-ui': minor
---

`ChatMessage` now renders assistant text as Markdown by default.

- Assistant text parts are parsed as Markdown with GFM (tables, task lists, strikethrough, autolinks) by a built-in renderer: `react-markdown` and `remark-gfm` ship as dependencies of `motet-ui`, so nothing has to be installed or wired up. Fenced code is handed to `CodeBlock`, raw HTML is not parsed, and links open in the same tab.
- Single newlines are kept by CSS, so a model that writes one line per thought does not lose its line breaks.
- User messages stay plain text with their line breaks; nothing in a user turn is formatted.
- `renderText` still takes over both roles. Hosts that already pass it see no change; to get the old plain text back, return it yourself, for example `renderText={(part) => <span className="whitespace-pre-line">{part.text}</span>}`.
- Images are not rendered (`![alt](url)` draws nothing, alt text included), so a reply cannot make the browser fetch a URL it names. Pass `renderText` if you want images. This keeps the library free of the network requests a remote image would cause.
- Copy still copies the original Markdown source. While a reply streams, the cursor sits inline after a final paragraph or heading and on the line below a list, table or code block.
- The CommonJS entry (`require('motet-ui')`, `require('motet-ui/ai')`) now needs Node 22.12 or newer: `react-markdown` and `remark-gfm` are ESM-only, and older Node cannot `require()` them. ESM builds are unaffected.
