---
name: motet
description: Install and use Motet, the presentation-only React component library for an agent product's two front ends: the chat surface and the developer console. Use when adding chat messages, process steps, prompts, dashboards or console UI to a React/Next.js app, wiring AI SDK messages to Motet, or configuring the @motet shadcn registry namespace.
---

# Use Motet in a React project

Motet draws an agent product's two front ends — the chat and the console around it — from one set of typed parts. It is a monochrome React component library in three groups (foundation, AI, console), including `ChatMessage`, `Conversation`, `ToolApproval`, `PromptComposer`, `Checkbox`, `DropdownMenu`, `Skeleton`, `Avatar`, `DataTable`, `UsageQuotaBar`, `RequestLog`, `TraceTimeline` and `Playground`, sharing `--mt-*` tokens. It is a view layer: no chat runtime, no adapter in the core entries (no AI SDK dependency for the default install), and no library-initiated network requests — the sole browser-loaded image is a host-supplied `CitationSource.favicon` http(s) URL on a `sources` part. `motet-ui/ai-sdk` is an optional adapter entry that requires the host to install `ai`; see AI SDK messages below. You own fetching, streaming and message state. Requires React 18 or 19. `MotetProvider.labels` overrides short built-in copy and `aria-label`s for a subtree: per-component override prop > provider labels > English default.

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

The machine-readable index of every item (`$schema`, `name`, `homepage`, `version`, dependencies and file targets) is `https://rodson.github.io/motet-ui/r/registry.json`; use it to enumerate what the namespace offers.

## Upgrading

Motet is on `0.x`: until 1.0, a minor release may change or remove public props and exports. Read `CHANGELOG.md` (its "Removed" section) and `SECURITY.md`'s supported version lines before bumping; pin an exact version if an API change would break your app. On the npm route run `pnpm update motet-ui --latest` (the caret range a normal install writes does not reach the next 0.x minor). Registry copies are source you own: `pnpm update` does not touch them, so re-add every installed item with `npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json --overwrite` (and the same for each other item, enumerated by the index) and review the diffs together; shared theme tokens and lib helpers are overwritten, so mixing releases is unsupported. The index's `version` says which npm release those files came from, and there is no automatic migration. See `https://rodson.github.io/motet-ui/en/docs/getting-started/#upgrading` (Chinese: `https://rodson.github.io/motet-ui/zh/docs/getting-started/#upgrading`).

## AI SDK messages

`ChatMessage` takes an ordered `parts` array of seven kinds: `text`, `process` (a collapsible `ProcessTimeline` of thinking, tool, skill and nested `agent` steps), `plan` (a `PlanList` whose steps may carry an `assignee`), `artifact`, `interjection` (a user message sent mid-turn, queued or delivered), `file` and `sources`. `ProcessStep` also accepts `children` for nested steps (capped at `MAX_STEP_DEPTH`) and a `waiting` status. To render AI SDK UI messages, install `ai` (optional peer `^7.1.5`) and import `toMotetParts` from `motet-ui/ai-sdk`:

```sh
pnpm add ai
```

```tsx
import { toMotetParts } from 'motet-ui/ai-sdk'

<ChatMessage id={message.id} role="assistant" parts={toMotetParts(message)} />
```

`toMotetParts(message)` keeps text parts in order and gathers reasoning and tool parts into one leading `process` part; `source-url` parts become one `sources` part rendered by `ChatMessage`; `file` parts become file chips; tool rules can add `plan` and `artifact` parts; a `steering-message` part becomes an `interjection` (empty or non-text content dropped, ids deduplicated); data parts are not drawn. Pass `processLabels` and `renderStepDetail` to `ChatMessage` to change the timeline's labels and step bodies, and `extraModes` to `PromptComposer` for extra host-owned mode chips (ids `think` and `web` are reserved). The `motet-ui/ai-sdk` entry is optional: the core entries stay free of any AI SDK dependency, so hosts can also write their own mapper. See `https://rodson.github.io/motet-ui/en/docs/ai-sdk/` (Chinese: `https://rodson.github.io/motet-ui/zh/docs/ai-sdk/`).

For any other agent runtime there is no adapter to install: fold its events into the same parts with a host-owned mapper. The event → part contract, a reducer example, named runtime entry points, file diff / terminal step bodies and the boundaries are in `https://rodson.github.io/motet-ui/en/docs/agent-runtimes/` (Chinese: `https://rodson.github.io/motet-ui/zh/docs/agent-runtimes/`); other runtimes get documentation recipes only.

## Chat UI

Assistant text renders as Markdown (GFM) by default — fenced code goes to `CodeBlock`, single newlines are kept, raw HTML is not parsed, images are dropped; user text and interjections stay plain, and `renderText` overrides text parts in both roles (not interjections). `CodeBlock` has a small built-in tokenizer for common languages; syntax highlighting for anything else goes through its `highlight` slot.

Four host-owned capabilities sit around the turn: `ChatMessage` message actions (regenerate, edit, feedback, branches), its error state with retry, `Conversation` (a sticky-scroll `role="log"` container for a host-owned message list), and `ToolApproval` (an approve/deny card returned from `renderStepDetail` for a `waiting` step). Write the decision back to your own state.

Four foundation primitives complete the kit: `Checkbox` (a checked or mixed choice, state owned by the host), `DropdownMenu` (a portalled `role="menu"` of host-supplied actions, with focus and keyboard behaviour), `Skeleton` (a decorative loading placeholder for text, rectangles and circles) and `Avatar` (monochrome initials or a host icon, never an `<img>` or a URL). All four are exported from `motet-ui/foundation` (and the root entry).

## Console views

`RequestLog` draws host-owned `entries` as a table with a status filter row above it (status chip = icon plus visible word); `TraceTimeline` draws a single neutral-fill span chart on one shared axis with a hover/focus tooltip and a table-view twin that renders every span, so no value is tooltip-only; `Playground` is a shell whose `controls` / `output` slots and `onRun` / `onReset` actions belong to the host. All three are exported from `motet-ui/console` (and the root entry), render only props, and use their own `labels` prop for short copy. `TraceTimeline`'s `durationMs` is a minimum window: `total = Math.max(provided, derivedTotal)`, so the axis always contains every plotted span.

## Where to look up props

Each component has an en/zh docs page with live previews, a props table and its own install command: `https://rodson.github.io/motet-ui/en/docs/components/<group>/<slug>/` where `<group>` is `foundation`, `ai` or `console` (e.g. `/en/docs/components/ai/chat-message/`). Also see `https://rodson.github.io/motet-ui/en/docs/getting-started/`, `https://rodson.github.io/motet-ui/en/docs/theming/` and `https://rodson.github.io/motet-ui/llms.txt`.
