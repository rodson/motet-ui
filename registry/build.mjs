/*
 * motet-ui shadcn registry generator
 * ==================================
 *
 * `pnpm registry:build` turns `packages/motet-ui/src` into a shadcn registry,
 * so `npx shadcn@latest add <url>/r/<name>.json` copies a component's source
 * into an app. There is no second copy of any component: every file is read
 * from the library source and transformed on the way out (see transforms.mjs).
 *
 * Output (`registry/public/r/`, served under REGISTRY_BASE_URL):
 *   <name>.json    one registry item per module, files inlined as `content`
 *   registry.json  the index: every item, without file contents
 *
 * Items
 *   - Components (`components/<group>/<file>.tsx`) -> `registry:ui` items
 *     named after the file, installed at `components/motet/<file>.tsx`.
 *     Public components carry their group as `categories`; components no
 *     entry point exports (e.g. `overlay-shell`) are `internal`.
 *   - Libs (`lib/<file>.ts(x)`) -> `registry:lib` items at `lib/motet/<file>`,
 *     category `lib`. `lib/utils` is never shipped: every shadcn app already
 *     has an identical `cn` at `@/lib/utils`, so imports point there.
 *   - `motet-theme` (`registry:theme`): the `--mt-*` tokens as `cssVars` and the
 *     `motet-*` keyframes/classes as `css`. Every component depends on it.
 *   Everything lives under a `motet/` folder so an install never overwrites
 *   the app's own shadcn components, and `registryDependencies` are absolute
 *   URLs, because a bare name such as `button` means shadcn's own Button.
 *
 * Theming in a shadcn app
 *   The tokens are written to the app's CSS the shadcn way: `light` on `:root`
 *   (Paper), `dark` on `.dark` (Obsidian). Motet components therefore follow
 *   the app's `.dark` class. The `data-mt-theme` attribute (and
 *   `<MotetProvider theme>`) is the npm package's mechanism and has no effect
 *   on registry installs. DOM and utility classes are identical in both
 *   outputs; only the stylesheet source and import paths differ.
 *
 * Environment
 *   REGISTRY_BASE_URL  where `r/` is served (default https://rodson.github.io/motet-ui)
 */
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, extname, join, posix } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'
import { cssFromBase, cssVarsFromTokens, ensureUseClient, rewriteImports } from './transforms.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const DEFAULT_SRC = join(HERE, '../packages/motet-ui/src')
const DEFAULT_OUT = join(HERE, 'public')
export const DEFAULT_BASE_URL = 'https://rodson.github.io/motet-ui'

const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json'
const THEME = 'motet-theme'
/** Already present in every shadcn app (`cn` and React itself). */
const PROVIDED_PACKAGES = new Set(['react', 'react-dom', 'clsx', 'tailwind-merge'])
/**
 * Listed without a version. The shadcn CLI reinstalls any dependency that
 * carries one, even when the app already has it, and every shadcn app ships
 * lucide-react (often an older major than motet-ui's): bare, the app keeps its
 * own. Every other package is pinned to the range motet-ui builds against.
 */
const UNPINNED_PACKAGES = new Set(['lucide-react'])
/** Names that would clash with a generated file in `r/`. */
const RESERVED_NAMES = new Set(['registry', THEME])

/**
 * @param {object} [options]
 * @param {string} [options.srcDir] library `src/`
 * @param {string} [options.outDir] output root; items land in `<outDir>/r`
 * @param {string} [options.baseUrl] public URL of `<outDir>`
 * @param {(message: string) => void} [options.log]
 * @returns {Promise<{ items: object[] }>}
 */
export async function build({
  srcDir = DEFAULT_SRC,
  outDir = DEFAULT_OUT,
  baseUrl = process.env.REGISTRY_BASE_URL || DEFAULT_BASE_URL,
  log = console.log,
} = {}) {
  baseUrl = normaliseBaseUrl(baseUrl)
  const itemUrl = (name) => `${baseUrl}/r/${name}.json`

  const pkg = JSON.parse(await readFile(join(srcDir, '../package.json'), 'utf8'))
  const template = JSON.parse(
    (await readFile(join(HERE, 'registry.json.template'), 'utf8'))
      .replaceAll('{{REGISTRY_BASE_URL}}', baseUrl)
      .replaceAll('{{VERSION}}', pkg.version),
  )

  const publicComponents = await findPublicComponents(srcDir)
  const modules = await collectModules(srcDir, publicComponents)

  const names = new Map()
  for (const module of modules.values()) {
    if (RESERVED_NAMES.has(module.name)) throw new Error(`${module.path}: '${module.name}' is a reserved item name`)
    if (names.has(module.name)) {
      throw new Error(`${module.path} and ${names.get(module.name)} would both be named '${module.name}'`)
    }
    names.set(module.name, module.path)
  }

  const items = []
  for (const module of [...modules.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    const isComponent = module.path.startsWith('components/')
    const type = isComponent ? 'registry:ui' : 'registry:lib'
    const group = module.path.split('/')[1]
    const categories = !isComponent ? ['lib'] : publicComponents.has(module.path) ? [group] : ['internal']

    const dependencies = module.packages
      .filter((name) => !PROVIDED_PACKAGES.has(name))
      .map((name) => {
        const range = pkg.dependencies?.[name]
        if (!range) throw new Error(`${module.path} imports '${name}', which motet-ui does not depend on`)
        return UNPINNED_PACKAGES.has(name) ? name : `${name}@${range}`
      })
    const registryDependencies = [
      ...new Set([
        ...module.internal.map((path) => itemUrl(modules.get(path).name)),
        ...(isComponent ? [itemUrl(THEME)] : []),
      ]),
    ].sort()

    items.push(
      compact({
        $schema: ITEM_SCHEMA,
        name: module.name,
        type,
        categories,
        dependencies,
        registryDependencies,
        files: [
          {
            path: module.path,
            type,
            target: `${isComponent ? 'components' : 'lib'}/motet/${basename(module.path)}`,
            content: module.content,
          },
        ],
      }),
    )
  }

  const themeTemplate = template.items.find((item) => item.name === THEME)
  if (!themeTemplate) throw new Error(`registry.json.template must describe '${THEME}'`)
  const { light, dark } = cssVarsFromTokens(await readFile(join(srcDir, 'styles/tokens.css'), 'utf8'))
  items.push({
    $schema: ITEM_SCHEMA,
    ...themeTemplate,
    cssVars: { light, dark },
    css: cssFromBase(await readFile(join(srcDir, 'styles/base.css'), 'utf8')),
  })
  items.sort((a, b) => a.name.localeCompare(b.name))

  const rDir = join(outDir, 'r')
  await rm(rDir, { recursive: true, force: true })
  await mkdir(rDir, { recursive: true })
  for (const item of items) await writeJson(join(rDir, `${item.name}.json`), item)
  await writeJson(join(rDir, 'registry.json'), {
    ...template,
    items: items.map(({ $schema, files, ...item }) =>
      compact({ ...item, files: files?.map(({ content, ...file }) => file) }),
    ),
  })

  log(`registry: ${items.length} items -> ${rDir} (base ${baseUrl})`)
  return { items }
}

/**
 * Component files the package exports, as `components/<group>/<file>.tsx`,
 * found by following `src/index.ts` through its re-exported entry points.
 */
async function findPublicComponents(srcDir) {
  const found = new Set()
  const visited = new Set()
  const visit = async (entry) => {
    if (visited.has(entry)) return
    visited.add(entry)
    const source = await readFile(join(srcDir, entry), 'utf8')
    for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
      if (!fileName.startsWith('.')) continue
      const path = resolveModule(srcDir, posix.join(posix.dirname(entry), fileName))
      if (path.startsWith('components/')) found.add(path)
      else if (!path.includes('/')) await visit(path) // another entry point, e.g. `foundation.ts`
    }
  }
  await visit('index.ts')
  if (found.size === 0) throw new Error('found no public components from src/index.ts')
  return found
}

/**
 * Every module the public components need, following relative imports
 * transitively, keyed by src-relative path. `lib/utils` is left to the app.
 */
async function collectModules(srcDir, roots) {
  const modules = new Map()
  const queue = [...roots]
  while (queue.length > 0) {
    const path = queue.shift()
    if (modules.has(path)) continue
    const file = join(srcDir, path)
    const source = await readFile(file, 'utf8')
    const { code, internal, packages } = rewriteImports(source, { file, srcDir })
    const deps = [...new Set(internal.map((target) => resolveModule(srcDir, target)))]
    modules.set(path, {
      path,
      name: basename(path, extname(path)),
      content: ensureUseClient(code),
      internal: deps,
      packages,
    })
    queue.push(...deps)
  }
  return modules
}

/** `components/ai/kbd` -> `components/ai/kbd.tsx` (whichever exists). */
function resolveModule(srcDir, target) {
  for (const candidate of [target, `${target}.tsx`, `${target}.ts`]) {
    if (extname(candidate) && existsSync(join(srcDir, candidate))) return candidate
  }
  throw new Error(`cannot resolve '${target}' in ${srcDir}`)
}

function normaliseBaseUrl(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error(`REGISTRY_BASE_URL must be an absolute URL, got '${value}'`)
  }
  return url.href.replace(/\/+$/, '')
}

/** Drops empty arrays so items only carry the fields they use. */
function compact(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0)),
  )
}

async function writeJson(path, value) {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await build()
}
