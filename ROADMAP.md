# Roadmap

Motet 0.1.0 is the first release: 37 components, two themes, the npm package, the shadcn registry and the bilingual docs site. This file says what comes next and what is deliberately out of scope. It is a direction, not a promise of dates — issues and pull requests move it around.

## Now: make the first release easy to adopt

- A [starter app](./examples/starter/) that runs a chat surface and a console in the browser with no API key, no server and no Tailwind setup.
- Clear boundaries: [Why Motet](https://rodson.github.io/motet-ui/en/docs/why-motet/) compares it with the alternatives and lists when not to use it.
- Documentation for the pieces that are easy to get wrong: the [AI SDK mapping](https://rodson.github.io/motet-ui/en/docs/ai-sdk/), [theming and cascade layers](https://rodson.github.io/motet-ui/en/docs/theming/), and server rendering in [Getting started](https://rodson.github.io/motet-ui/en/docs/getting-started/).
- A GitHub Release for 0.1.0, npm provenance, and a demo recording of the live chat turn.

## Next: driven by what people actually try to build

Not ordered by priority; each item should come from a real issue or pull request.

- More complete recipes for `useChat`, streaming tool calls, Markdown via `renderText`, and syntax highlighting through `highlight`.
- A worked full-stack example (a Next.js app with a real route handler) alongside the browser-only starter.
- A showcase of apps built with Motet. Open an issue with a link if you have one.
- Component requests that fit the two halves: the chat surface and its developer console.
- More themes or a token editor, if overriding `--mt-*` turns out not to be enough.

## Deliberately out of scope

- A chat runtime, message persistence, agent state or model routing. Motet renders what you give it; use the AI SDK's `useChat`, assistant-ui or your own runtime.
- Bundling a Markdown renderer, syntax highlighter, chart library or icon set. The dependency choices stay with the host app.
- Server-side data tables and virtualised lists. `DataTable` works on rows already in the browser.
- Tailwind v3, React 17 and non-React frameworks. The npm stylesheet needs the native cascade layers Tailwind v4 emits, and the components are React 18/19 only.
- A colourful brand palette. Monochrome is the design, not a missing feature.

## How to influence it

Open an [issue](https://github.com/rodson/motet-ui/issues) describing what you were trying to build and where Motet got in the way — the [feature request template](./.github/ISSUE_TEMPLATE/feature_request.yml) asks for exactly that. Small fixes and examples are welcome; see [CONTRIBUTING.md](./CONTRIBUTING.md).
