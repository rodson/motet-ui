# motet-ui + AI SDK 7: real streamed chat

The smallest runnable example of a **real model** behind `motet-ui`: a Vite + React 19
frontend using `useChat()` from `@ai-sdk/react`, and a tiny Node HTTP server using
`streamText()` from `ai` with either `@ai-sdk/openai` (default) or `@ai-sdk/deepseek`. It streams one answer, maps AI SDK message
parts to `ChatMessage` parts with the `motet-ui/ai-sdk` mapper, and renders `PromptComposer`. Assistant text uses
the library's built-in Markdown renderer; no tools, no persistence, no Tailwind.

This directory is **an example, not part of the `motet-ui` library**. Like
`examples/starter`, it is deliberately outside `pnpm-workspace.yaml` and has no lockfile;
install it as a standalone project. The library's core entries still have no AI SDK or
provider dependency: `motet-ui/ai-sdk` is an optional entry with `ai` as an optional peer.

The API key is read **only** from `OPENAI_API_KEY` (default) or `DEEPSEEK_API_KEY` in
`server/index.mjs`, depending on `AI_PROVIDER`. The browser never sees it: it talks to the Vite dev server, and Vite
proxies `/api/chat` to the local server on port 8787.

## Run it

From a clone of this repository, first build the library at the **repository root**: the
example's `file:../../packages/motet-ui` dependency resolves to its generated `dist/`.

```bash
pnpm install --frozen-lockfile   # repository root, once per clone
pnpm --filter motet-ui build    # repository root, generates packages/motet-ui/dist
cd examples/ai-sdk-chat
pnpm install --ignore-workspace --no-frozen-lockfile
export OPENAI_API_KEY=sk-...   # never commit this, never prefix it with VITE_
pnpm dev
```

DeepSeek instead of OpenAI:

```bash
export AI_PROVIDER=deepseek
export DEEPSEEK_API_KEY=sk-...
pnpm dev
```

Then open http://localhost:5173 and send a message. `pnpm dev` starts both the API server
and Vite with `scripts/dev.mjs`; `Ctrl-C` stops both. If the provider's key is missing, the
server exits immediately with a clear error instead of failing on the first request.

`--ignore-workspace` is required because the directory sits under the monorepo root;
`--no-frozen-lockfile` is needed on CI (where `CI=true` makes pnpm require a lockfile) and
is harmless locally, since this example has no lockfile. Use pnpm here: the repository's
workspace build supplies `dist/`, and npm does not install the dependencies of a `file:`
directory. After changing the library, rebuild it at the repository root and
run the install command again: pnpm copies a `file:` dependency at install time, so the
example keeps the previous build until you reinstall.

Optional env vars:

| Variable | Default | Meaning |
| --- | --- | --- |
| `AI_PROVIDER` | `openai` | `openai` or `deepseek`. |
| `OPENAI_MODEL` | `gpt-4o-mini` | Any Chat Completions model, when `AI_PROVIDER=openai`. |
| `DEEPSEEK_MODEL` | `deepseek-v4-flash` | `deepseek-flash`, `deepseek-v4-flash` or `deepseek-v4-pro`. |
| `DEEPSEEK_BASE_URL` | `https://api.deepseek.com` | Point at a gateway or an OpenAI-compatible local endpoint. |
| `PORT` | `8787` | API server port; changing it also means changing the proxy target in `vite.config.ts`. |

DeepSeek retired the `deepseek-chat` / `deepseek-reasoner` aliases in July 2026. Its V4
models stream reasoning as `reasoning` parts, which `toMotetParts` gathers into the one
`process` part of the turn and `ChatMessage` draws in its `ProcessTimeline`.

## Verify without a key

```bash
pnpm typecheck   # tsc --noEmit, including the server via checkJs
pnpm build       # typecheck + vite build
```

Both need no API key and no network call to the model. CI runs `pnpm typecheck` and `pnpm build` here.

## How the pieces fit

| File | Role |
| --- | --- |
| `server/index.mjs` | One `/api/chat` POST handler: picks the provider from `AI_PROVIDER`, then `convertToModelMessages` + `streamText` + `toUIMessageStreamResponse`. |
| `src/App.tsx` | `useChat()`, `toMotetParts` from `motet-ui/ai-sdk`, `ChatMessage` with `streaming` driven by `status`, and `PromptComposer`. `useStickyScroll` watches `deps: [messages, status, error]` and keeps the full-width `.thread` wrapper pinned to the bottom as the reply grows, pausing once the reader is 48px or more from the bottom and resuming when they return within it. |
| `src/app.css` | `.thread` is the only scroll container (full width, so its scrollbar sits at the window edge); `.messages` centers the 720px conversation column inside it. |
| `vite.config.ts` | Proxies `/api/chat` to the local server, so the key stays server-side. |
| `scripts/dev.mjs` | Starts both processes together without extra dependencies. |

Versions are pinned to the AI SDK 7 line that was checked against each other:
`ai@7.1.5`, `@ai-sdk/react@4.0.201`, `@ai-sdk/openai@4.0.134`,
`@ai-sdk/deepseek@3.0.98` (plus `zod@^4` for their peer dependency).
`motet-ui` instead resolves to `file:../../packages/motet-ui`, so the example runs the
local, not-yet-published build; its `./ai-sdk` entry needs `ai@^7.1.5`.
`@ai-sdk/react@4` depends on exactly `ai@7.1.5`, and both providers share the same
`@ai-sdk/provider` / `@ai-sdk/provider-utils` versions.

`toMotetParts` keeps text parts in order and collects reasoning and tool parts into a
single leading `process` part and appends a deduplicated `sources` part that `ChatMessage`
renders as an interactive popover; files and data parts are not drawn. For the mapper, tool steps, message metadata, the route
handler and Markdown rendering, see the [AI SDK guide](https://rodson.github.io/motet-ui/en/docs/ai-sdk/),
especially [the mapper section](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#mapper),
[the route section](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#route)
and [the sticky scroll section](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#sticky-scroll).
