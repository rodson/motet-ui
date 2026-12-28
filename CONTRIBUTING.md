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
pnpm version:check
pnpm --filter motet-ui test:packaging
pnpm --filter motet-ui build
pnpm registry:build
pnpm --filter docs build
```

`pnpm build` runs every package's build in one command and works on a fresh clone.

## Where to start

Issues labelled `good first issue` are scoped to be small. Typos, doc fixes, a new preview, a recipe or an example under `examples/` are all useful pull requests: they need no changeset (see below), though CI still runs the full check list. For a docs-only change, `pnpm lint` and `pnpm --filter docs build` catch most problems locally before you push.

If you want to propose a component or a prop, the [feature request template](.github/ISSUE_TEMPLATE/feature_request.yml) asks what you were trying to build and what got in the way — that's more useful than an API sketch on its own; [Why Motet](apps/docs/content/en/why-motet.mdx) covers what the library deliberately leaves to its host.

Trying the library in your own app and reporting where you got stuck also helps: the [try-it feedback template](.github/ISSUE_TEMPLATE/try_it_feedback.yml) collects the install route, version and first friction point, and the [showcase template](.github/ISSUE_TEMPLATE/showcase.yml) collects real projects for the README.

## Changesets

User-facing changes need a changeset, which becomes the changelog entry and drives the version bump:

```sh
pnpm changeset
```

Pick `motet-ui`, choose the bump, and describe the change from a consumer's point of view. Docs-only and internal changes do not need one.

## Releasing

Every release is driven by a changeset (`pnpm changeset`). The release workflow runs `pnpm version:sync` as its `version-script`: `changeset version` bumps `packages/motet-ui/package.json` and writes `packages/motet-ui/CHANGELOG.md`, then `scripts/sync-version.mjs --write` puts every derived fact into the same Version Packages PR. The first release, 0.1.0, was published directly from the version in `package.json`.

`--write` updates `**<version>**` in both changelog pages, the `motet-ui` dependency in `examples/starter/package.json`, the supported-versions table in `SECURITY.md`, and inserts a `## <version> — unreleased` section into the root `CHANGELOG.md` with single-line items taken from the changesets-generated changelog. It never rewrites a section that already exists, so editing the release notes or replacing `unreleased` with the publish date is safe. `pnpm version:check` is the read-only CI gate: it fails with the list of stale files if any derived fact disagrees with `package.json`.

The version PR runs the same CI checks, including `pnpm version:check`; `apps/docs/tests/changelog.test.tsx` additionally checks that the newest root changelog section matches `package.json` and that its status is `unreleased` or an ISO date. Do not merge a red version PR. The two human actions left at release time are:

1. Review the generated PR and polish the root `CHANGELOG.md` notes if they need an editor; replace `unreleased` with the publish date when it is known (and correct it if it slipped).
2. Confirm the PR is green. `docs/assets/hero.png` and `apps/docs/public/og.png` do not carry a version, so a release never requires recapturing them; recapture only when the visible home-page copy or composition changes (see `docs/assets/README.md`).

One CI exception: `Build examples/starter` probes npm for the version in `packages/motet-ui/package.json` and skips its install/build while that version is unpublished — the version PR, and the merge push before the publish finishes, are exactly that window. Every other check always runs, including `pnpm version:check`; the starter install/build runs normally again on the next push once the release is out.

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org) (`feat(ui): ...`, `fix(docs): ...`).
- Keep a pull request to one logical change, and fill in the template.
- New or changed components need tests, and docs for any public prop.

## Conduct

Participation is covered by the [Code of Conduct](CODE_OF_CONDUCT.md).
