#!/usr/bin/env node
/**
 * Copies the generated shadcn registry (`registry/public/r/*.json`) into
 * `public/r/`, so the static export serves it at `<basePath>/r/<name>.json`,
 * the URL every shadcn install command on the site points at (Ruling 54).
 * Runs as part of `build` (after the registry build) and `predev`.
 *
 * A missing registry is an error, not a skip: skipping would ship a site
 * whose install commands all 404. Build it first with `pnpm registry:build`.
 *
 * Usage: node scripts/sync-registry.mjs [from] [to]
 * (defaults: <repo>/registry/public/r and apps/docs/public/r)
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const from = resolve(process.argv[2] ?? join(here, '../../../registry/public/r'))
const to = resolve(process.argv[3] ?? join(here, '../public/r'))
const show = (path) => relative(process.cwd(), path) || '.'

function fail(message) {
  console.error(`sync-registry: ${message}`)
  console.error('  Build the registry first: pnpm registry:build (from the repo root).')
  process.exit(1)
}

if (!existsSync(from) || !statSync(from).isDirectory()) {
  fail(`no registry output at ${from}`)
}
if (!existsSync(join(from, 'registry.json'))) {
  fail(`${from} has no registry.json, so the registry build is missing or incomplete`)
}

const files = readdirSync(from).filter((name) => name.endsWith('.json'))

// Start from an empty target so an item removed from the registry is not served.
rmSync(to, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
for (const name of files) copyFileSync(join(from, name), join(to, name))

console.log(`sync-registry: copied ${files.length} file(s) from ${show(from)} to ${show(to)}`)
