# motet-ui + AI SDK 7: real streamed chat

The smallest runnable example of a **real model** behind `motet-ui`: a Vite + React 19
frontend using `useChat()` from `@ai-sdk/react`, and a tiny Node HTTP server using
`streamText()` from `ai` with `@ai-sdk/openai`. It streams one answer, maps AI SDK message
parts to `ChatMessage` parts, and renders `PromptComposer`. No Markdown, no tools, no
persistence, no Tailwind.

This directory is **an example, not part of the `motet-ui` library**. Like
`examples/starter`, it is deliberately outside `pnpm-workspace.yaml` and has no lockfile;
install it as a standalone project. The library itself still has no runtime AI SDK or
provider dependency.

The API key is read **only** from the `OPENAI_API_KEY` environment variable in
`server/index.mjs`. The browser never sees it: it talks to the Vite dev server, and Vite
proxies `/api/chat` to the local server on port 8787.

## Run it

From a clone of this repository:

```bash
cd examples/ai-sdk-chat
pnpm install --ignore-workspace --no-frozen-lockfile
export OPENAI_API_KEY=sk-...   # never commit this, never prefix it with VITE_
pnpm dev
```

Then open http://localhost:5173 and send a message. `pnpm dev` starts both the API server
and Vite with `scripts/dev.mjs`; `Ctrl-C` stops both. If `OPENAI_API_KEY` is missing, the
server exits immediately with a clear error instead of failing on the first request.

`--ignore-workspace` is required because the directory sits under the monorepo root;
`--no-frozen-lockfile` is needed on CI (where `CI=true` makes pnpm require a lockfile) and
is harmless locally, since this example has no lockfile. With npm, use `npm install` and
`npm run dev` instead.

Optional env vars: `OPENAI_MODEL` (default `gpt-4o-mini`; any Chat Completions model
works) and `PORT` for the API server (default `8787`; changing it also means changing the
proxy target in `vite.config.ts`).

## Verify without a key

```bash
pnpm typecheck   # tsc --noEmit, including the server via checkJs
pnpm build       # typecheck + vite build
```

Both need no API key and no network call to the model. CI runs `pnpm typecheck` here.

## How the pieces fit

| File | Role |
| --- | --- |
| `server/index.mjs` | One `/api/chat` POST handler: `convertToModelMessages` + `streamText` + `toUIMessageStreamResponse`. |
| `src/lib/to-motet-parts.ts` | Minimal `toMotetParts(message)` mapper (text + reasoning). |
| `src/App.tsx` | `useChat()`, `ChatMessage` with `streaming` driven by `status`, and `PromptComposer`. |
| `vite.config.ts` | Proxies `/api/chat` to the local server, so the key stays server-side. |
| `scripts/dev.mjs` | Starts both processes together without extra dependencies. |

Versions are pinned to the AI SDK 7 line that was checked against each other:
`ai@7.1.5`, `@ai-sdk/react@4.0.201`, `@ai-sdk/openai@4.0.134` (plus `zod@^4` for their
peer dependency). `@ai-sdk/react@4` depends on exactly `ai@7.1.5`.

For the full mapper (tools, sources, message metadata), the route handler and Markdown
rendering, see the [AI SDK guide](https://rodson.github.io/motet-ui/en/docs/ai-sdk/),
especially [the mapper section](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#mapper)
and [the route section](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#route).
