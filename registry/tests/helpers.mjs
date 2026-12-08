import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

export const REGISTRY_DIR = fileURLToPath(new URL('..', import.meta.url))
export const SRC_DIR = fileURLToPath(new URL('../../packages/motet-ui/src', import.meta.url))
export const TMP_DIR = join(REGISTRY_DIR, '.tmp')
/** Generator output for the test run (`<outDir>/r/*.json`). */
export const OUT_DIR = join(TMP_DIR, 'public')
export const R_DIR = join(OUT_DIR, 'r')
/** The generated files laid out as a shadcn app would receive them. */
export const APP_DIR = join(TMP_DIR, 'app')
export const BASE_URL = 'https://rodson.github.io/motet-ui'

export const itemPath = (name) => join(R_DIR, `${name}.json`)

export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'))
}

/** The index at `r/registry.json`. */
export async function readIndex() {
  return readJson(join(R_DIR, 'registry.json'))
}

/** Every emitted item, keyed by name, read back from disk. */
export async function readItems() {
  const index = await readIndex()
  // Guards every "for each item" assertion against passing on an empty registry.
  if (!Array.isArray(index.items) || index.items.length === 0) throw new Error('registry index lists no items')
  const items = {}
  for (const { name } of index.items) items[name] = await readJson(itemPath(name))
  return items
}

/** Item name from a `registryDependencies` URL. */
export const depName = (url) => basename(new URL(url).pathname, '.json')

/** Names in `name`'s transitive `registryDependencies`, excluding itself. */
export function dependencyClosure(items, name) {
  const seen = new Set()
  const queue = [name]
  while (queue.length > 0) {
    for (const url of items[queue.pop()]?.registryDependencies ?? []) {
      const dep = depName(url)
      if (dep === name || seen.has(dep)) continue
      seen.add(dep)
      queue.push(dep)
    }
  }
  return seen
}

/** Files an install of `name` writes, keyed by target, as the shadcn CLI resolves the tree. */
export function installedFiles(items, name) {
  const files = new Map()
  for (const itemName of [name, ...dependencyClosure(items, name)]) {
    for (const file of items[itemName]?.files ?? []) files.set(file.target, { ...file, itemName })
  }
  return files
}

/**
 * Module specifiers a file imports (static, type-only, re-exports and dynamic
 * imports), parsed by TypeScript so strings and comments never match.
 */
export function importSpecifiers(source) {
  return ts.preProcessFile(source, true, true).importedFiles.map((file) => file.fileName)
}

/** `--mt-*` declarations in `tokens.css`: `{ obsidian: {...}, paper: {...} }`, values whitespace-collapsed. */
export async function readTokens() {
  const css = await readFile(join(SRC_DIR, 'styles/tokens.css'), 'utf8')
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const blocks = {}
  for (const [, selector, body] of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const tokens = {}
    for (const [, name, value] of body.matchAll(/(--mt-[\w-]+)\s*:\s*([^;]+);/g)) {
      tokens[name] = value.trim().replace(/\s+/g, ' ')
    }
    blocks[selector.trim()] = tokens
  }
  return { obsidian: blocks['.motet'], paper: blocks[".motet[data-mt-theme='paper']"] }
}

/** Public component files (`components/<group>/<file>.tsx`), parsed from the package entry points. */
export async function publicComponentFiles() {
  const files = new Set()
  for (const entry of ['index.ts', 'foundation.ts', 'ai.ts', 'console.ts']) {
    const source = await readFile(join(SRC_DIR, entry), 'utf8')
    for (const specifier of importSpecifiers(source)) {
      if (specifier.startsWith('./components/')) files.add(`${specifier.slice(2)}.tsx`)
    }
  }
  return [...files].sort()
}
