**Audience:** React developers on r/reactjs and web developers on r/webdev who build chat interfaces or developer dashboards.

## r/reactjs

**Title:** Motet: React components for AI chat interfaces and the developer console around them (MIT, npm or shadcn)

**Body:**

Motet is a React component library I built for both halves of an AI product: the chat surface and the console behind it.

- **AI (11):** `ChatMessage` renders a turn as an ordered list of typed parts (text, reasoning, tool calls, code, sources, files). Around it: `ThinkingAccordion`, `ToolCallCard`, `SourceCitations`, `StreamingText`, `CodeBlock`, `PromptComposer`, `ModelSelector`, `PromptStarterGrid`, `CommandPalette`, `VoiceWave`.
- **Console (10):** `DataTable` with search, sorting, filter pills, selection and paging; `UsageQuotaBar`, `MetricCard`, `AlertBanner`, `Modal`, `SlideOverDrawer`, `Select`, `Pagination`, `Breadcrumbs`, `EmptyState`.
- **Foundation (16):** buttons, inputs, tabs, tooltips, toasts and the rest of the primitives the other two groups are built from.

A few decisions that may matter to you:

- No Markdown renderer or syntax highlighter is bundled. Text goes through a `renderText` slot and code through a `highlight` slot, so you keep the libraries you already use.
- Stateful components such as `Tabs`, `Switch`, `Select` and `Slider` take a value with its change handler, or keep their own state.
- Every component renders on the server without touching `window`, and every module is marked `'use client'`, so App Router server components can import them.
- Styles are scoped to a `.motet` root. Base styles sit in a cascade layer below your utilities, so a `className` on a component wins; hover and focus styles sit just above them and give way to the same variant in `className`.

Two ways to install: `pnpm add motet-ui` plus one stylesheet import (Tailwind not required), or `npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json` to copy the source into a Tailwind v4 project.

Docs, with a live preview of every component: https://rodson.github.io/motet-ui/
Code: https://github.com/rodson/motet-ui

I'd like feedback on the component APIs, especially the message parts.

## r/webdev

**Title:** I made a monochrome component kit for AI chat screens and the dashboards around them

**Body:**

Motet is an MIT-licensed React library with 37 components for the two screens most AI products end up building: a chat, and a console for API keys, usage and logs.

The docs site shows three full pages built only from the components: a chat page, a usage console and an API key manager. The home page runs a scripted chat turn in your browser: a question is typed, reasoning steps appear, a tool is called, and the answer streams with citations.

It comes in a dark theme (Obsidian) and a light one (Paper), both on the same `--mt-*` CSS variables, and it works with or without Tailwind (v4 if you use it).

Docs: https://rodson.github.io/motet-ui/
Code: https://github.com/rodson/motet-ui

Comments on the design and the accessibility are welcome.

## Suggested image

[`../assets/hero.png`](../assets/hero.png), attached to both posts.

r/webdev allows self-promotion only on Showoff Saturday, with the matching flair (as of writing; verify before posting), so the r/webdev post goes up on a Saturday.

The repo owner posts these personally, after checking each subreddit's current rules on self-promotion.
