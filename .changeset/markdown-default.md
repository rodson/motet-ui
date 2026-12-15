---
'motet-ui': minor
---

`ChatMessage` now renders assistant text as Markdown by default.

- Assistant text parts are parsed as Markdown with GFM (tables, task lists, strikethrough, autolinks) by a built-in renderer: `react-markdown` and `remark-gfm` ship as dependencies of `motet-ui`, so nothing has to be installed or wired up. Fenced code is handed to `CodeBlock`, raw HTML is not parsed, and links open in the same tab.
- Single newlines are kept by CSS, so a model that writes one line per thought does not lose its line breaks.
- User messages stay plain text with their line breaks; nothing in a user turn is formatted.
- `renderText` still takes over both roles. Hosts that already pass it see no change; to get the old plain text back, return it yourself, for example `renderText={(part) => <span className="whitespace-pre-line">{part.text}</span>}`.
- Copy still copies the original Markdown source, and the streaming cursor now sits inline at the end of the last text part.
