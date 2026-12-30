**English** | [简体中文](./README.zh-CN.md)

# Motet

### The agent turn, and the console around it.

React components for an agent product's two front ends — the chat and the console — drawn from one set of typed parts. No chat runtime; scoped CSS; an optional AI SDK adapter entry.

**Two front ends, one voice.** An AI product ends up with a chat surface and, later, a developer console for keys, usage, request logs and traces — usually from different kits. Motet gives both halves one package, one set of `--mt-*` tokens and one set of keyboard rules. `ChatMessage` draws one turn; `RequestLog`, `TraceTimeline` and `Playground` draw the console beside it.

**A turn is a contract, not a string.** `ChatMessage` takes parts of seven kinds — `text`, `process`, `plan`, `artifact`, `interjection`, `file` and `sources` — with nested `agent` steps under `children`, `waiting` as a step status and mid-turn steering as an `interjection`. Any runtime can emit those parts: the [optional `motet-ui/ai-sdk` adapter](https://rodson.github.io/motet-ui/en/docs/ai-sdk/) maps `useChat` messages with `toMotetParts`, and the [agent runtimes guide](https://rodson.github.io/motet-ui/en/docs/agent-runtimes/) is the event → part contract for a mapper of your own.

**Bring your own runtime.** Streaming, persistence and agent state stay in your app. Motet makes no library-initiated network requests (a host-supplied `favicon` on a sources part is the only browser-loaded image) and the core has no AI SDK dependency. Every rule lives inside `.motet`, with a defined override order.

[![npm version](https://img.shields.io/npm/v/motet-ui)](https://www.npmjs.com/package/motet-ui)
[![CI](https://github.com/rodson/motet-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rodson/motet-ui/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

[Live docs & demo](https://rodson.github.io/motet-ui/en/) · [Watch the demo](https://rodson.github.io/motet-ui/en/#demo) · [Getting started](https://rodson.github.io/motet-ui/en/docs/getting-started/) · [Why Motet](https://rodson.github.io/motet-ui/en/docs/why-motet/) · [Starter app](https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter) · [Changelog](./CHANGELOG.md)

![The Motet docs home page in the Obsidian theme: the headline “The agent turn, and the console around it.”, the install command, and the top of a live demo with a plan list](./docs/assets/hero.png)

**See a whole agent turn in nine seconds:** a question is typed, a plan lands, steps and a nested agent step stream in, an approval step settles, an artifact diff appears, and the answer streams in as Markdown with a code block: every piece a Motet component. The loop then moves to the console side — RequestLog's status filter, TraceTimeline's chart and table views, and Playground's status and Run controls, captured from their exported docs pages.

![The live demo on the docs home page playing a scripted agent turn: a plan list, process steps, an approval step settling, an artifact diff, and a Markdown answer with a code block; followed by the exported RequestLog, TraceTimeline and Playground preview pages](./docs/assets/demo.gif)

## Quick start

### npm

```sh
pnpm add motet-ui
```

```tsx title="app/page.tsx"
import 'motet-ui/styles.css'
import { ChatMessage, MotetProvider } from 'motet-ui'

export default function Page() {
  return (
    <MotetProvider style={{ padding: 24 }}>
      <ChatMessage id="q1" role="user" content="What does Motet cover?" />
    </MotetProvider>
  )
}
```

You can use an element with `className="motet"` instead of `MotetProvider`. Tailwind is not needed; if your app uses it, it must be v4.

Every module is marked `'use client'`, so a Server Component can render Motet with plain props, but callback and render props (`onCopy`, `renderText`, `onChange`…) have to be passed from a client component of your own ([Server rendering](https://rodson.github.io/motet-ui/en/docs/getting-started/#ssr)).

### shadcn

```sh
npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json
```

```tsx
import { ChatMessage } from '@/components/motet/chat-message'
<ChatMessage id="q1" role="user" content="What does Motet cover?" />
```

Needs a shadcn project (`components.json`) on Tailwind v4. The CLI writes the tokens into your global CSS, and the theme follows your app's `.dark` class.

Both routes need React 18 or 19. [Getting started](https://rodson.github.io/motet-ui/en/docs/getting-started/) walks through each one.

Want to see a whole app before installing? [The starter](./examples/starter/) runs a chat surface and a console in the browser with no API key, no server and no Tailwind setup.

## Why Motet

- **One agent turn, drawn from parts.** A `ChatMessage` takes typed parts of seven kinds — `text`, `process`, `plan`, `artifact`, `interjection`, `file` and `sources`. Process steps nest `agent` steps in `children` and use `waiting` as a status; an `interjection` part is steering sent while the turn runs. The host decides what a part means; Motet renders it.
- **Two halves, one kit.** The chat surface and the console around it come from one package, one token set and one set of keyboard rules: message parts sit beside usage meters, data tables and API key management.
- **Stays out of your CSS.** Every rule is scoped to `.motet`. Base styles sit below your utilities, so `className` wins; hover and focus styles give way to the same variant on the element `className` reaches. Works with plain CSS or Tailwind v4.
- **Pick how you own it.** Install the compiled package with one stylesheet (no Tailwind required), or copy the source in with the shadcn CLI and edit it like your own code. Both render the same DOM.
- **Replies that read like replies.** Assistant text is Markdown with GFM out of the box: fenced code goes to `CodeBlock`, tables, task lists and strikethrough work, and single newlines survive; user text stays plain. `renderText` takes over both roles when you want a renderer of your own. `CodeBlock` has a small built-in tokenizer for common languages, and a `highlight` slot for Shiki, Prism or whatever you already use.
- **Server-rendered, keyboard-ready.** Every component renders without touching `window`, every module is marked `'use client'`; arrow keys in lists, focus traps in dialogs, visible focus rings.

[Scope, boundaries and when Motet is the wrong choice →](https://rodson.github.io/motet-ui/en/docs/why-motet/)

[Compared with other kits](https://rodson.github.io/motet-ui/en/docs/why-motet/#comparison) covers when to use Motet and when to use AI SDK Elements, assistant-ui, prompt-kit or a general component library instead.

## Components

<details>
<summary><strong>All components</strong> — foundation, AI and console</summary>

### Foundation

- [`Button`](https://rodson.github.io/motet-ui/en/docs/components/foundation/button/): native button with five variants, five sizes, icons, a keyboard hint and a loading state.
- [`Input`](https://rodson.github.io/motet-ui/en/docs/components/foundation/input/): text field with a label, hint, error message and an optional icon or trailing content.
- [`Tabs`](https://rodson.github.io/motet-ui/en/docs/components/foundation/tabs/): tab list with optional counts; arrow keys, Home and End move between tabs.
- [`Tooltip`](https://rodson.github.io/motet-ui/en/docs/components/foundation/tooltip/): a label on hover or keyboard focus, with an optional shortcut.
- [`Switch`](https://rodson.github.io/motet-ui/en/docs/components/foundation/switch/): on/off toggle with an optional label and description.
- [`Slider`](https://rodson.github.io/motet-ui/en/docs/components/foundation/slider/): single-thumb range control with a labelled readout and keyboard support.
- [`SegmentedControl`](https://rodson.github.io/motet-ui/en/docs/components/foundation/segmented-control/): single-choice control for a few options, generic over the value type.
- [`Toast`](https://rodson.github.io/motet-ui/en/docs/components/foundation/toast/): controlled message at the bottom of the screen, with an optional action.
- [`ApiKeyInput`](https://rodson.github.io/motet-ui/en/docs/components/foundation/api-key-input/): masked field for secrets, with reveal and copy buttons.
- [`Badge`](https://rodson.github.io/motet-ui/en/docs/components/foundation/badge/): pill for a status, a count or a label.
- [`Kbd`](https://rodson.github.io/motet-ui/en/docs/components/foundation/kbd/): keycap for a keyboard shortcut.
- [`SurfaceCard`](https://rodson.github.io/motet-ui/en/docs/components/foundation/surface-card/): bordered container on the surface or raised background.
- [`Typography`](https://rodson.github.io/motet-ui/en/docs/components/foundation/typography/): five text styles, each able to render any element.
- [`BrandGlyph`](https://rodson.github.io/motet-ui/en/docs/components/foundation/brand-glyph/): an orbital glyph you can pass as a chat message avatar.
- [`MotetMark`](https://rodson.github.io/motet-ui/en/docs/components/foundation/motet-mark/): the Motet logo, drawn in the current colour.
- [`MotetProvider`](https://rodson.github.io/motet-ui/en/docs/components/foundation/motet-provider/): the root that applies Motet's styles and a theme to everything inside it.
- [`Checkbox`](https://rodson.github.io/motet-ui/en/docs/components/foundation/checkbox/): a checked or mixed choice with an optional label and description; the host owns the state.
- [`DropdownMenu`](https://rodson.github.io/motet-ui/en/docs/components/foundation/dropdown-menu/): a trigger and a portalled menu of host-supplied actions, with focus and keyboard behaviour built in.
- [`Skeleton`](https://rodson.github.io/motet-ui/en/docs/components/foundation/skeleton/): a decorative loading placeholder for text rows, rectangles and circles.
- [`Avatar`](https://rodson.github.io/motet-ui/en/docs/components/foundation/avatar/): monochrome initials or a host icon in a small circle, with no image loading.

### AI

- [`ChatMessage`](https://rodson.github.io/motet-ui/en/docs/components/ai/chat-message/): one turn built from typed parts of seven kinds — `text`, `process`, `plan`, `artifact`, `interjection`, `file` and `sources`; process steps nest `agent` steps and use `waiting` as a status, steering arrives as an `interjection`, and assistant text renders as Markdown.
- [`PromptComposer`](https://rodson.github.io/motet-ui/en/docs/components/ai/prompt-composer/): auto-growing chat input that renders two mode chips and an optional model picker from declarative props, plus Send and Stop buttons; `toolbar` remains an escape hatch.
- [`ProcessTimeline`](https://rodson.github.io/motet-ui/en/docs/components/ai/process-timeline/): a turn's thinking and tool steps in one collapsible block, open while it runs and closed when it finishes, with "Worked for 47s" as its done label.
- [`CodeBlock`](https://rodson.github.io/motet-ui/en/docs/components/ai/code-block/): code panel with a language header, line numbers, Copy, and an optional Run button with output.
- [`PromptStarterGrid`](https://rodson.github.io/motet-ui/en/docs/components/ai/prompt-starter-grid/): suggested prompts for an empty chat, as cards or pills.
- [`ModelSelector`](https://rodson.github.io/motet-ui/en/docs/components/ai/model-selector/): pill button opening a portalled listbox of AI models, with rich option rows, an "N available" count and disabled options for ones the host has not enabled.
- [`FilePreviewPane`](https://rodson.github.io/motet-ui/en/docs/components/ai/file-preview-pane/): right-hand pane for opened files, one tab per file with a PDF, image or text viewer; the host owns the tab list and the active id.
- [`Conversation`](https://rodson.github.io/motet-ui/en/docs/components/ai/conversation/): scrollable `role="log"` container for a host-owned message list; follows new content near the bottom and shows a "Scroll to bottom" button when it does not.
- [`ToolApproval`](https://rodson.github.io/motet-ui/en/docs/components/ai/tool-approval/): decision card for a waiting tool step, with bounded plain-text arguments and optional Approve / Deny callbacks; the host owns the answer.

### Console

- [`DataTable`](https://rodson.github.io/motet-ui/en/docs/components/console/data-table/): search, sortable columns, filter pills, row selection and pagination, all in the browser.
- [`MetricCard`](https://rodson.github.io/motet-ui/en/docs/components/console/metric-card/): a label, a figure, an optional change badge, a caption and a bar chart.
- [`UsageQuotaBar`](https://rodson.github.io/motet-ui/en/docs/components/console/usage-quota-bar/): used and limit figures for a metered quota, changing colour at 75% and 90%.
- [`AlertBanner`](https://rodson.github.io/motet-ui/en/docs/components/console/alert-banner/): inline notice in four tones, with an optional action and dismiss button.
- [`Modal`](https://rodson.github.io/motet-ui/en/docs/components/console/modal/): dialog with a title, body and action bar; traps focus, and Escape calls `onClose`.
- [`SlideOverDrawer`](https://rodson.github.io/motet-ui/en/docs/components/console/slide-over-drawer/): edge-anchored panel for details, with the same focus trap and Escape as `Modal`.
- [`Select`](https://rodson.github.io/motet-ui/en/docs/components/console/select/): button that opens a list of options, each with an optional monospace note.
- [`Pagination`](https://rodson.github.io/motet-ui/en/docs/components/console/pagination/): previous and next around numbered pages, with an optional “1–10 of 78” range.
- [`Breadcrumbs`](https://rodson.github.io/motet-ui/en/docs/components/console/breadcrumbs/): the pages above the current one, as links or buttons.
- [`EmptyState`](https://rodson.github.io/motet-ui/en/docs/components/console/empty-state/): icon, title, sentence and action for a list or page with nothing in it yet.
- [`RequestLog`](https://rodson.github.io/motet-ui/en/docs/components/console/request-log/): a request log table with a status filter row above it, an icon-plus-text status chip and a bounded plain-text detail row.
- [`TraceTimeline`](https://rodson.github.io/motet-ui/en/docs/components/console/trace-timeline/): a monochrome span chart on one shared axis, with a hover/focus tooltip and a table view that lists every span.
- [`Playground`](https://rodson.github.io/motet-ui/en/docs/components/console/playground/): a shell for host-owned controls and output, with a status chip and Run / Reset buttons.

</details>

Three [blocks](https://rodson.github.io/motet-ui/en/docs/blocks/chat-page/) put them together: a chat page, a usage console and API key management.

## How it is built

- Obsidian (dark) and Paper (light) are the same `--mt-*` tokens with different values.
- Like the AI SDK's UI messages, a `ChatMessage` is built from typed parts of seven kinds — `text`, `process`, `plan`, `artifact`, `interjection`, `file` and `sources`. Process steps nest `agent` steps in `children` and use `waiting` as a status; steering sent while a turn runs arrives as an `interjection` part. The optional `motet-ui/ai-sdk` adapter emits all of them from `useChat` messages with `toMotetParts`. See [AI SDK](https://rodson.github.io/motet-ui/en/docs/ai-sdk/).
- Assistant text is Markdown (GFM) by default, rendered by a built-in `react-markdown` + `remark-gfm` module; user text stays plain and `renderText` overrides both. Raw HTML is not parsed and images are dropped, so a reply cannot make the browser fetch anything. `CodeBlock` has a small built-in tokenizer and an optional `highlight` slot for the highlighter you already use.
- Styles are scoped to `.motet`. Base styles sit in a layer below your utilities, so `className` wins; hover, focus and disabled styles sit just above and give way to the same variant on the element `className` reaches.
- Every component renders on the server without touching `window`, and every module is marked `'use client'`.
- Components carry roles and labels; tabs, menus and sliders take arrow keys; dialogs trap focus and close on Escape; focus rings are visible.

## Upgrading

Motet is on `0.x`: a minor release may change or remove public props and exports before 1.0. Read [CHANGELOG.md](./CHANGELOG.md) and the [upgrading guide](https://rodson.github.io/motet-ui/en/docs/getting-started/#upgrading) before bumping; [SECURITY.md](./SECURITY.md) lists the supported version lines. On the npm route use `pnpm update motet-ui --latest` (the caret range a normal install writes does not reach the next 0.x minor); shadcn registry copies are source you own, so re-add every installed item with `npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json --overwrite` (and the same for each other item) and review the diff together, since shared theme tokens are overwritten.

## Documentation

The docs site, in English and Chinese, has a live preview, the props and the install commands for every component: <https://rodson.github.io/motet-ui/>. The machine-readable [shadcn registry index](https://rodson.github.io/motet-ui/r/registry.json) and [llms.txt](https://rodson.github.io/motet-ui/llms.txt) are there for coding agents. The [starter](./examples/starter/) runs a chat and a console without an API key; [Why Motet](https://rodson.github.io/motet-ui/en/docs/why-motet/) covers the scope, boundaries and when Motet is the wrong choice.

## Try it

Two five-minute paths, depending on what you want to learn:

1. **See a whole agent turn:** open the [starter on StackBlitz](https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter) — no API key, no server, no Tailwind. Expand the `export_report` step and approve or deny it; switch to the Console tab for the other half of the kit.
2. **Install one component:** `pnpm add motet-ui` and render `<ChatMessage>` from the [Quick start](#quick-start), or use the shadcn route if you already have a `components.json`. Then swap its `parts` for your own runtime's events with the [agent runtimes guide](https://rodson.github.io/motet-ui/en/docs/agent-runtimes/#custom-mapper).

If anything is unclear or in your way, [tell us what you tried](https://github.com/rodson/motet-ui/issues/new?template=try_it_feedback.yml) — the form asks for the route, the version and the first friction point. Built something real? [Submit it for the showcase](https://github.com/rodson/motet-ui/issues/new?template=showcase.yml).

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](./CONTRIBUTING.md) covers setup, the checks CI runs and changesets. Security issues can be reported privately as described in [SECURITY.md](./SECURITY.md). This project follows the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Showcase

Apps and sites built with Motet. These are the runnable examples in this repository; the list grows as people share what they built.

- [Starter](./examples/starter/) — a chat surface and a console in the browser, all seven part kinds, no API key or server. [Run it on StackBlitz](https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter).
- [AI SDK chat](./examples/ai-sdk-chat/) — the same view layer behind a real model, using `useChat` and the optional `motet-ui/ai-sdk` mapper; the API key stays on its tiny Node server.

Built something with Motet? [Submit it for the showcase](https://github.com/rodson/motet-ui/issues/new?template=showcase.yml) and we'll add the link here.

## License

[MIT](./LICENSE) © Rodson Luo
