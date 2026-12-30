# motet-ui

React components for an agent product's two front ends — the chat and the console — drawn from one set of typed parts. No chat runtime; scoped CSS; an optional AI SDK adapter entry.

```sh
pnpm add motet-ui
```

```tsx
import 'motet-ui/styles.css'
import { ChatMessage, MotetProvider } from 'motet-ui'
```

Render the components inside `MotetProvider` or an element with `className="motet"`. React 18 or 19; Tailwind is not needed, and if your app uses it, it must be v4. The CommonJS entry (`require('motet-ui')`) needs Node 22.12 or newer, because the Markdown renderer's `react-markdown` and `remark-gfm` are ESM-only.

Every module is marked `'use client'`, so a Server Component can render Motet with plain props, but callback and render props (`onCopy`, `renderText`, `onChange`…) have to be passed from a client component of your own ([Server rendering](https://rodson.github.io/motet-ui/en/docs/getting-started/#ssr)).

- [Why Motet](https://rodson.github.io/motet-ui/en/docs/why-motet/): scope, boundaries and when not to use it.
- [Starter app](https://github.com/rodson/motet-ui/tree/main/examples/starter): a chat and a console in the browser, no API key or server.
- [Getting started](https://rodson.github.io/motet-ui/en/docs/getting-started/): install, the Motet root, and the shadcn route that copies the source instead.
- Assistant text is Markdown (GFM) by default: fenced code goes to `CodeBlock`, tables, task lists and single newlines work, user text stays plain, and `renderText` overrides both. Raw HTML is not parsed and images are dropped.
- [Components](https://rodson.github.io/motet-ui/en/docs/#whats-included): components in three groups (Foundation, AI, Console), also importable from `motet-ui/foundation`, `motet-ui/ai` and `motet-ui/console`.
- Documentation in [English](https://rodson.github.io/motet-ui/en/docs/) and [简体中文](https://rodson.github.io/motet-ui/zh/docs/).
- Source and issues: [github.com/rodson/motet-ui](https://github.com/rodson/motet-ui)

MIT license, © Rodson Luo.
