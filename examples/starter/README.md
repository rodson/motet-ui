# motet-ui starter

A browser-only Vite + React 19 + TypeScript app showing what makes `motet-ui` different:
an **AI chat surface** and a **developer console** built from the same component kit and
the same `--mt-*` tokens. Switch between the two with `Tabs`.

No API key, no backend, no network calls, no `ai` package, no Tailwind setup. The chat
answer is a short scripted progression driven by one `setTimeout` in `src/ChatView.tsx`.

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

`src/ChatView.tsx` builds a `ChatMessage` from typed `ChatMessagePart` objects
(`reasoning`, `tool`, `text`, `sources`). To connect a model, replace `partsAt(tick)` and
the timer with `useChat()` from `@ai-sdk/react` plus a small `toMotetParts(message)`
mapper, and pass `streaming={status === 'streaming'}` to the last assistant message.
The console tab needs no changes: its `MetricCard`, `UsageQuotaBar`, `ApiKeyInput`,
`AlertBanner` and `DataTable` already use the same tokens.

Full walkthrough, including the mapper, the route handler, and Markdown rendering:
https://rodson.github.io/motet-ui/en/docs/ai-sdk/

## Where things live

| File | Role |
| --- | --- |
| `src/main.tsx` | Imports `motet-ui/styles.css` once, mounts `<App />`. |
| `src/App.tsx` | `<MotetProvider theme="obsidian">` + `Tabs` switching views. |
| `src/ChatView.tsx` | `ChatMessage` parts, scripted streaming, `PromptComposer`. |
| `src/ConsoleView.tsx` | Static console components. |
| `src/app.css` | A dozen plain-CSS layout rules; library styles do the rest. |
