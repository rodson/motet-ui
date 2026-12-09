**Audience:** React and frontend developers on X who build AI products or developer tools.

## Thread

**1/5**

Motet: monochrome React components for AI chat surfaces and the developer console around them.

37 components, a dark and a light theme, MIT.

https://rodson.github.io/motet-ui/

**2/5**

The chat side: ChatMessage renders a turn as typed parts (text, reasoning, tool calls, code, sources, files). ThinkingAccordion, ToolCallCard, SourceCitations, StreamingText and PromptComposer cover the rest of the turn.

**3/5**

The console side: a DataTable with search, sorting, filters and paging, usage quota bars, metric cards, modals and drawers, on the same tokens as the chat, so the two screens look like one product.

**4/5**

Install it two ways:

pnpm add motet-ui, plus one stylesheet import. No Tailwind needed.

Or copy the source into a Tailwind v4 project:
npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json

**5/5**

No Markdown renderer or highlighter bundled: bring yours through the renderText and highlight slots. Server-rendered, 'use client' on every module, arrow keys in lists and focus traps in dialogs.

Code and issues: https://github.com/rodson/motet-ui

## Suggested image

[`../assets/hero.png`](../assets/hero.png), attached to post 1.

The repo owner posts this thread personally.
