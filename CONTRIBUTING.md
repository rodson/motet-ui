# Contributing to motet-ui

Thanks for helping. This is a pnpm workspace: the library in `packages/motet-ui`, the docs site in `apps/docs`, and the shadcn registry generator in `registry`.

## Setup

You need Node 22.12 or newer and pnpm 10 (`.mise.toml` pins both).

```sh
pnpm install --frozen-lockfile
```

## Checks

Run these before opening a pull request. CI runs the same list in the same order.

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm --filter motet-ui test:packaging
pnpm --filter motet-ui build
pnpm registry:build
pnpm --filter docs build
```

`pnpm build` runs every package's build in one command and works on a fresh clone.

## Where to start

Issues labelled `good first issue` are scoped to be small. Typos, doc fixes, a new preview, a recipe or an example under `examples/` are all useful pull requests: they need no changeset (see below), though CI still runs the full check list. For a docs-only change, `pnpm lint` and `pnpm --filter docs build` catch most problems locally before you push.

If you want to propose a component or a prop, the [feature request template](.github/ISSUE_TEMPLATE/feature_request.yml) asks what you were trying to build and what got in the way — that's more useful than an API sketch on its own; [Why Motet](apps/docs/content/en/why-motet.mdx) covers what the library deliberately leaves to its host.

## Changesets

User-facing changes need a changeset, which becomes the changelog entry and drives the version bump:

```sh
pnpm changeset
```

Pick `motet-ui`, choose the bump, and describe the change from a consumer's point of view. Docs-only and internal changes do not need one.

## Releasing

Every release is driven by a changeset (`pnpm changeset`), which opens the version PR; the first release, 0.1.0, was published directly from the version in `package.json`.

The docs site renders the root `CHANGELOG.md`, but changesets writes its entries to `packages/motet-ui/CHANGELOG.md`. A version PR therefore also adds its section to the root file, headed `## <version> — <YYYY-MM-DD>`, before it is merged. If the publish date is not known yet, the heading may read `## <version> — unreleased`; replace `unreleased` with the date when the release goes out, and correct the date if it slipped.

The version PR runs the same CI checks, and `apps/docs/tests/changelog.test.tsx` fails if the root changelog or the two changelog pages disagree with `package.json`. Do not merge a red version PR; sync the new version everywhere first:

1. Add the new section to the root `CHANGELOG.md`, following the wording and `Added` / `Fixed` sections of the changesets-generated `packages/motet-ui/CHANGELOG.md`.
2. Update `**<version>**` in `apps/docs/content/en/changelog.mdx` and `apps/docs/content/zh/changelog.mdx`, and the `v0.x` eyebrow in `apps/docs/lib/home-copy.ts`.
3. Update the supported version in `SECURITY.md`, the dependency in `examples/starter/package.json` and `examples/ai-sdk-chat/package.json`, and the placeholder in `.github/ISSUE_TEMPLATE/bug_report.yml`.
4. If the eyebrow changed, recapture `docs/assets/hero.png` and `apps/docs/public/og.png` (see `docs/assets/README.md`). Steps 3 and 4 have no test guarding them.

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org) (`feat(ui): ...`, `fix(docs): ...`).
- Keep a pull request to one logical change, and fill in the template.
- New or changed components need tests, and docs for any public prop.

## Conduct

Participation is covered by the [Code of Conduct](CODE_OF_CONDUCT.md).
