# motet-ui starter

A browser-only Vite + React 19 + TypeScript app showing what makes `motet-ui` different:
an **AI chat surface** and a **developer console** built from the same component kit and
the same `--mt-*` tokens. Switch between the two with `Tabs`.

No API key, no backend, no network calls, no `ai` package, no Tailwind setup. The chat
answer is a short scripted progression driven by one `setTimeout` in `src/ChatView.tsx`.
About 1.3 s in the script pauses: expand the `export_report` step and choose Approve or
Deny to let it continue.

## What the chat shows

`Conversation` holds the thread, and `ChatMessage` renders all seven `ChatMessagePart`
kinds from local scripted data: `process`, `plan`, `text`, `file`, `artifact`,
`interjection` and `sources`. The script reveals them in that order, with one
`status: 'waiting'` step for exporting a report.

The approval card (`ToolApproval`, returned from `renderStepDetail` for the `export` step)
and the message action bar (regenerate, edit, feedback, `‹ 1/2 ›` branch navigation) are
**host-owned local state** in `ChatView.tsx`: approving settles the step as `done` and
writes the scripted report, while denying settles it as `error`, suppresses the report
and its write step, and leaves the plan's export item pending. Both decisions let the
single timer continue;
the other actions only change local values. No decision, feedback or branch is sent
anywhere. `PromptComposer` stays local too.

## Run it

```bash
npm install && npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173). `npm run build` type-checks
and produces `dist/`, and `npm run preview` serves that build. With pnpm, use
`pnpm install --ignore-workspace` — this directory is deliberately outside the monorepo's
`pnpm-workspace.yaml`, so it installs like a standalone project.

## Open it on StackBlitz

https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter

StackBlitz installs dependencies and starts the dev server in your browser. This URL only
works once the repo (including `examples/starter`) has been pushed to GitHub `main`.

## Make the chat real

This starter is deliberately **zero-setup**: no `ai` package, no backend dependency, no
API key, and no lockfile. That is why it installs with one command and runs on StackBlitz
in the browser. Do not add a model key here.

The runnable version is the sibling example, at `../ai-sdk-chat/` relative to this
directory after cloning the repo. It uses the local library build, so from the
**repository root** install and build that first (see `../ai-sdk-chat/README.md`):

```bash
pnpm install --frozen-lockfile   # repository root
pnpm --filter motet-ui build    # repository root
cd examples/ai-sdk-chat
pnpm install --ignore-workspace --no-frozen-lockfile
export OPENAI_API_KEY=sk-...   # server-side only, never a VITE_ variable
pnpm dev
```

Then open http://localhost:5173 and send a message. It is the exact end-to-end version
of the swap described below: `useChat()` from `@ai-sdk/react`, the `toMotetParts(message)`
mapper, `ChatMessage` with `streaming` following `status`, `PromptComposer`, and a tiny
Node `/api/chat` handler using `streamText()`. The key is read from the environment by
the server only; Vite proxies `/api/chat` to it. `pnpm typecheck` and `pnpm build` there
need no key and run in CI.

To wire it into your own app instead, install `ai` and import the official mapper
from `motet-ui/ai-sdk`, then follow the
[AI SDK guide](https://rodson.github.io/motet-ui/en/docs/ai-sdk/):

1. [Map a message](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#mapper) — `pnpm add ai` and `import { toMotetParts } from 'motet-ui/ai-sdk'`.
2. [Render the chat](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#chat) — `useChat` + `ChatMessage` + `PromptComposer`, `streaming` from `status`.
3. [The route handler](https://rodson.github.io/motet-ui/en/docs/ai-sdk/#route) — `convertToModelMessages` + `streamText` + `toUIMessageStreamResponse`.

In `src/ChatView.tsx`, replace the local part constants, `partsAt(tick, branchIndex, approval)`
and the `setTimeout` with `toMotetParts(message)` from `useChat()`, and pass
`streaming={status === 'submitted' || status === 'streaming'}` to the last assistant
message. Keep the host-owned callbacks — `renderStepDetail` for approvals, and
`onRegenerate` / `onEdit` / `onFeedback` / `branch` for the action bar — but have them
talk to your own app state instead of local `useState`. The console tab needs no changes: its
`MetricCard`, `UsageQuotaBar`, `ApiKeyInput`, `AlertBanner` and `DataTable` already use
the same tokens.

## Tell us where it broke

The most useful feedback is the first confusing step. [Open a try-it feedback issue](https://github.com/rodson/motet-ui/issues/new?template=try_it_feedback.yml)
with what you tried and where you stopped; a reproducible defect belongs in the bug report form instead.

## Where things live

| File | Role |
| --- | --- |
| `src/main.tsx` | Imports `motet-ui/styles.css` once, mounts `<App />`. |
| `src/App.tsx` | `<MotetProvider theme="obsidian">` + `Tabs` switching views. |
| `src/ChatView.tsx` | Seven `ChatMessage` parts, `Conversation`, `ToolApproval`, message actions, scripted streaming, `PromptComposer`. |
| `src/ConsoleView.tsx` | Static console components. |
| `src/app.css` | A dozen plain-CSS layout rules; library styles do the rest. |
