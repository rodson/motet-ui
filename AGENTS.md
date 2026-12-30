# AGENTS.md

## What Motet is

Motet draws an agent product's two front ends — the chat surface and the developer console around it — from one set of typed parts, on one set of `--mt-*` tokens. The turn is an event → part contract: hosts fold their runtime's events into `ChatMessage` parts, and Motet renders them.

`motet-ui` is a pnpm monorepo for a presentation-only React component library: monochrome components in three groups (foundation, AI, console) for AI chat surfaces and the developer console around them, on one set of `--mt-*` tokens. There is no chat runtime and no network requests initiated by the library (the sole exception is a browser-loaded `CitationSource.favicon` http(s) URL on a `sources` part), and no adapter in the core entries (`index`, `foundation`, `ai`, `console`). There is no AI SDK dependency in the core entries; `motet-ui/ai-sdk` is an optional adapter entry that ships `toMotetParts` (plus the `ChatUIMessage` and `MotetPartRules` types); the host installs `ai` (optional peer, `^7.1.5`) and imports `toMotetParts` from `motet-ui/ai-sdk`. `ChatMessage` draws seven part kinds — `text`, `process`, `plan`, `artifact`, `interjection`, `file` and `sources` — and `toMotetParts` emits all of them (plan/artifact via `rules.tool`, `steering-message` → `interjection`, `file` → file chip), with nested `agent` steps on `ProcessStep.children` and `waiting` as a step status. `ChatMessage` also takes optional message actions, editing, feedback, branches and an error state with retry; `Conversation` is a sticky-scroll `role="log"` container for a host-owned message list, and `ToolApproval` draws a host-owned decision card for a `waiting` step through `renderStepDetail`. The foundation group adds four primitives exported from `motet-ui/foundation` (and the root entry): `Checkbox` (a checked or mixed choice), `DropdownMenu` (a portalled menu of host-owned actions), `Skeleton` (a decorative loading placeholder) and `Avatar` (monochrome initials or a host icon, with no image loading). `MotetProvider.labels` supplies short built-in copy and `aria-label`s for a subtree, with priority per-component override prop > provider labels > English default. The console group adds `RequestLog` (an in-memory log table with a status filter row above it), `TraceTimeline` (one neutral-fill span chart on a shared axis, with a table-view twin that renders every span) and `Playground` (a host-owned controls/output shell); all three only render props. The en/zh AI SDK guides show that wiring; hosts can still write their own mapper.

**Hard rule, never violate it:** do not add a runtime, state manager, network layer, AI SDK / LLM dependency or adapter package to the core entries of `packages/motet-ui`. The `./ai-sdk` entry is the one allowed adapter: `ai` must stay an optional peer and must never be imported by `src/index.ts` or the group barrels. Components render the props they are given; fetching, streaming, persistence and agent state belong to the host app. Do not add an install command or CLI that does not exist in the repo or in shadcn's CLI.

## Repo map

| Path | What lives there |
| --- | --- |
| `packages/motet-ui/src/` | The library: `components/{foundation,ai,console}/`, group barrels (`foundation.ts`, `ai.ts`, `console.ts`), `index.ts`, `styles.css`, plus the optional `ai-sdk.ts` barrel and its `adapters/ai-sdk/` mapper (not re-exported by `index.ts`). The adapter's declaration file references `./ai.js` for the `ChatMessagePart` type; keep its type imports local so the core entries never depend on `ai`. |
| `apps/docs/` | Next.js 16 + Fumadocs static export (`output: 'export'`, basePath `/motet-ui`). `content/en/` and `content/zh/` hold MDX (including the bilingual `agent-runtimes.mdx` runtime mapping guide); `components/` holds previews; `lib/install.ts` owns install commands; `tests/` is vitest; `scripts/check-export.mjs` is the postbuild check. |
| `apps/docs/public/` | Files copied into `out/` by the export: `r/` (shadcn registry JSON), `index.html` (the `/` → `./en/` redirect), `llms.txt`. |
| `registry/` | `build.mjs` generates the registry items + `r/registry.json` from library source; `apps/docs/scripts/sync-registry.mjs` copies them to `apps/docs/public/r/`. |
| `examples/starter/` | A runnable chat + console app with no server or API key. |
| `examples/ai-sdk-chat/` | A standalone real-model example: Vite client + tiny Node `/api/chat` server using AI SDK 7; the key stays in `OPENAI_API_KEY` on the server. |

Docs are a GitHub Pages project site: `https://rodson.github.io/motet-ui/` and `https://rodson.github.io/motet-ui/r/registry.json` (the machine-readable shadcn registry index).

## Commands

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm registry:build
pnpm --filter docs build
pnpm --filter docs test
```

`pnpm --filter docs build` runs `registry:build`, `sync-registry.mjs`, `next build` and `check-export.mjs`; run `pnpm registry:build` before touching anything in `apps/docs/public/r/`. CI runs the checks listed in `CONTRIBUTING.md` in that order.

## Two install routes

- **npm (no Tailwind CSS required):** `pnpm add motet-ui`, then `import 'motet-ui/styles.css'` once and render inside a `.motet` root or `MotetProvider`. Theme via `data-mt-theme` or `MotetProvider`'s `theme`. If the app does use Tailwind, it must be v4.
- **shadcn registry (requires Tailwind CSS v4):** `npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json`. The CLI writes `components/motet/`, `lib/motet/` and the `--mt-*` tokens into global CSS; the theme follows the app's `.dark` class.

The two theme mechanisms are mutually exclusive: `data-mt-theme` / `<MotetProvider theme>` do nothing in registry copies, and `.dark` does not switch themes in the npm package. Do not change `REGISTRY_URL` in `apps/docs/lib/install.ts`: bare names install shadcn's own components, so absolute URLs must keep working. **Upgrading:** the package is on `0.x`, so a minor release may change or remove public API; the bilingual `[#upgrading]` section in `apps/docs/content/{en,zh}/getting-started.mdx` (`https://rodson.github.io/motet-ui/en/docs/getting-started/#upgrading`) is the canonical upgrade/version policy, with `SECURITY.md` and `CHANGELOG.md` as the derived facts. Keep agent-facing entrypoints in sync when it changes. On the npm route use `pnpm update motet-ui --latest` (the caret range a normal install writes does not reach the next 0.x minor); on the registry route re-add every installed item together with `--overwrite`, because shared theme tokens are overwritten and mixing releases is unsupported.

For a shadcn namespace, add this to the consumer's `components.json`:

```json
{
  "registries": {
    "@motet": "https://rodson.github.io/motet-ui/r/{name}.json"
  }
}
```

Then `npx shadcn@latest add @motet/chat-message` works: the CLI substitutes the item name into the `{name}.json` URL template above. `https://rodson.github.io/motet-ui/r/registry.json` is the machine-readable index for enumerating what the namespace offers; it is not what resolves an individual item.

## Rules for changes

- **Docs are bilingual.** Every page, heading, heading id (`[#id]`), preview and link under `content/en/` needs its translated counterpart under `content/zh/` — no copying English into zh. English pages stay English, Chinese pages stay Chinese. Component pages come in en/zh pairs with the same props documented.
- **Registry content is generated.** Edit `packages/motet-ui/src/`, then `pnpm registry:build` and sync; never hand-edit `apps/docs/public/r/*.json`.
- **Component copy and styles:** deliberately monochrome, driven by `--mt-*` tokens; no hardcoded brand colours, no syntax highlighter bundled (use the `highlight` slot). Assistant text is Markdown (GFM) by default through the internal `src/components/ai/markdown.tsx` (`react-markdown` + `remark-gfm`); user bubbles stay plain text, and `renderText` overrides both roles. Raw HTML is not parsed and Markdown `<img>` is disallowed, so neither can pull in a remote URL. The only `<img>` a component renders is a host-supplied http(s) `favicon` on a `sources` part, with `referrerPolicy="no-referrer"`. Every rule is scoped to `.motet`, base styles below Tailwind's `utilities` layer, state styles in `motet-states`. Every module is `'use client'`, renders without `window`/`document`, and keeps keyboard/ARIA behaviour. User-facing strings are short and descriptive, not marketing.
- **Public API changes** need docs for any new prop in both locales, a test, and a changeset (`pnpm changeset`) when user-facing. Docs-only and internal changes do not need a changeset.
- **Agent-facing entrypoints** are `AGENTS.md`, `skills/motet/SKILL.md` and `apps/docs/public/llms.txt`; keep them in sync when install commands or boundaries change. `check-export.mjs` must not lose existing checks.
- **Other runtimes get docs recipes only.** The bilingual guide `apps/docs/content/{en,zh}/agent-runtimes.mdx` (`https://rodson.github.io/motet-ui/en/docs/agent-runtimes/` / `https://rodson.github.io/motet-ui/zh/docs/agent-runtimes/`) holds the event → part mapping contract and a host-owned mapper; never turn it into an adapter package, a core dependency or an install command for a named runtime.
