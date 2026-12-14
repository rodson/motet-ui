---
name: motet
description: Install and use Motet, the presentation-only React component library for AI chat surfaces and developer consoles. Use when adding chat messages, tool calls, prompts, dashboards or console UI to a React/Next.js app, wiring AI SDK messages to Motet, or configuring the @motet shadcn registry namespace.
---

# Use Motet in a React project

Motet is 38 monochrome React components (`ChatMessage`, `PromptComposer`, `DataTable`, `UsageQuotaBar`…) sharing `--mt-*` tokens. It is a view layer: no chat runtime, no network requests, no adapter package, no AI SDK dependency. You own fetching, streaming and message state. Requires React 18 or 19.

## Route 1: npm (no Tailwind CSS needed)

```sh
pnpm add motet-ui
```

```tsx
import 'motet-ui/styles.css' // once, at the app root
import { ChatMessage, MotetProvider } from 'motet-ui'

<MotetProvider theme="paper">
  <ChatMessage id="q1" role="user" content="What does Motet cover?" />
</MotetProvider>
```

Import the stylesheet once, next to global CSS; render inside `.motet` or `MotetProvider`. Theme is `data-mt-theme="obsidian" | "paper"` or `MotetProvider`'s `theme` (default Obsidian). If the app uses Tailwind, it must be Tailwind CSS v4 and the layer order must be declared before Motet's stylesheet loads.

## Route 2: shadcn registry (requires Tailwind CSS v4)

Absolute URL, always valid:

```sh
npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json
```

Or add a namespace to `components.json` in a shadcn project:

```json
{
  "registries": {
    "@motet": "https://rodson.github.io/motet-ui/r/{name}.json"
  }
}
```

```sh
npx shadcn@latest add @motet/chat-message
```

```tsx
import { ChatMessage } from '@/components/motet/chat-message'
```

The CLI copies source into `components/motet/` and helpers into `lib/motet/`, and writes `--mt-*` tokens into global CSS. No stylesheet import, no `.motet` root: the theme follows the app's `.dark` class. `data-mt-theme` and `<MotetProvider theme>` do nothing here — the two theme mechanisms are mutually exclusive. A bare name such as `button` installs shadcn's own component; use `@motet/button` or the absolute URL.

The machine-readable index of all 50 items (`$schema`, `name`, `homepage`, dependencies and file targets) is `https://rodson.github.io/motet-ui/r/registry.json`; use it to enumerate what the namespace offers.

## AI SDK messages

`ChatMessage` takes an ordered `parts` array (text, reasoning, tool, sources, code, file, data). The mapping function from AI SDK UI messages to those parts is **documentation only**, not a package export: copy it from `https://rodson.github.io/motet-ui/en/docs/ai-sdk/` (Chinese: `https://rodson.github.io/motet-ui/zh/docs/ai-sdk/`). There is no adapter package to install. Markdown goes through `renderText`, syntax highlighting through `CodeBlock`'s `highlight` slot.

## Where to look up props

Each component has an en/zh docs page with live previews, a props table and its own install command: `https://rodson.github.io/motet-ui/en/docs/components/<group>/<slug>/` where `<group>` is `foundation`, `ai` or `console` (e.g. `/en/docs/components/ai/chat-message/`). Also see `https://rodson.github.io/motet-ui/en/docs/getting-started/`, `https://rodson.github.io/motet-ui/en/docs/theming/` and `https://rodson.github.io/motet-ui/llms.txt`.
