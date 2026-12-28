#!/usr/bin/env node
/**
 * Checks the static export after `next build`, so a broken site fails the
 * build instead of shipping. Runs as `postbuild`; pass a directory to check
 * something other than `out/`.
 *
 * The CSS check covers the cascade the site depends on: Tailwind's layers in
 * order, Motet's sublayers inside `components` (so docs utilities win), its
 * `motet-states` layer after `utilities` (so its hover and focus styles beat
 * the docs' copy of their base utilities), and the `.motet` theme rules. The minifier folds `@layer a, b;` order
 * statements into first appearance, which is how CSS defines layer order
 * anyway, so order is checked by first appearance.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const BASE_PATH = '/motet-ui'
const out = resolve(process.argv[2] ?? 'out')
const failures = []
const fail = (message) => failures.push(message)

function read(file) {
  const path = join(out, file)
  if (!existsSync(path)) {
    fail(`missing ${file}`)
    return ''
  }
  return readFileSync(path, 'utf8')
}

function walk(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? walk(path) : [path]
  })
}

// Pages and redirect.
const root = read('index.html')
if (root && !/http-equiv="refresh"[^>]*url=\.\/en\//.test(root)) {
  fail('index.html does not redirect to ./en/')
}
for (const lang of ['en', 'zh']) {
  for (const page of [`${lang}/index.html`, `${lang}/docs/index.html`]) {
    const html = read(page)
    if (!html) continue
    if (!html.includes(`<html lang="${lang}"`)) fail(`${page} is missing <html lang="${lang}">`)
    if (!html.includes('data-mt-theme="obsidian"')) fail(`${page} is missing data-mt-theme`)
    if (!html.includes(`${BASE_PATH}/_next/`)) fail(`${page} does not load assets from ${BASE_PATH}/_next/`)
    if (/fonts\.(googleapis|gstatic)\.com/.test(html)) fail(`${page} loads remote fonts`)
  }
}
for (const asset of ['favicon.svg', 'logo.svg']) read(asset)

// llms.txt is the agent-facing entrypoint served at /motet-ui/llms.txt. It has
// to ship with the export and point at the registry index, or an agent reading
// the site cannot discover the @motet namespace.
const REGISTRY_INDEX_URL = 'https://rodson.github.io/motet-ui/r/registry.json'
const llms = read('llms.txt')
if (llms && !llms.trim()) fail('llms.txt is empty')
if (llms && !llms.includes(REGISTRY_INDEX_URL)) fail('llms.txt does not link the registry index')

// Every MDX page under content/<lang>/ is exported as a page in its locale.
const content = fileURLToPath(new URL('../content', import.meta.url))
let docPages = 0
let missingCanonical = 0
let missingAlternates = 0
for (const lang of ['en', 'zh']) {
  const dir = join(content, lang)
  for (const file of walk(dir).filter((path) => path.endsWith('.mdx'))) {
    const slug = relative(dir, file).replace(/\.mdx$/, '').split('\\').join('/')
    const route = slug === 'index' ? '' : `${slug.replace(/\/index$/, '')}/`
    const page = `${lang}/docs/${route}index.html`
    const html = read(page)
    if (html && !html.includes(`<html lang="${lang}"`)) fail(`${page} is missing <html lang="${lang}">`)
    if (html && !html.includes('rel="canonical"')) missingCanonical++
    // Next's static export writes `hrefLang`; HTML attribute names are case-insensitive.
    if (html && !(/hreflang="en"/i.test(html) && /hreflang="zh-CN"/i.test(html))) missingAlternates++
    docPages++
  }
}
if (missingCanonical) fail(`${missingCanonical} exported docs pages are missing a canonical link`)
if (missingAlternates) fail(`${missingAlternates} exported docs pages are missing en/zh-CN hreflang links`)

// The shadcn registry, copied in by sync-registry.mjs: the index, the item the
// guides install, and every item an exported page advertises a URL for.
const REGISTRY_URL = 'https://rodson.github.io/motet-ui/r/'
const registryIndex = read('r/registry.json')
const chatMessage = read('r/chat-message.json')
let registryJson
if (registryIndex) {
  try {
    registryJson = JSON.parse(registryIndex)
  } catch {
    fail('r/registry.json is not JSON')
  }
}
if (registryJson && !registryJson.version) fail('r/registry.json has no version')
if (registryJson) {
  // The index claims which npm release the copied source came from; a stale
  // index would tell a host the wrong version to compare against.
  const packageVersion = JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../packages/motet-ui/package.json', import.meta.url)), 'utf8'),
  ).version
  if (registryJson.version !== packageVersion) {
    fail(`r/registry.json version ${JSON.stringify(registryJson.version)} does not match package version ${packageVersion}`)
  }
  for (const entry of registryJson.items ?? []) {
    const path = join(out, 'r', `${entry.name}.json`)
    if (!existsSync(path)) {
      fail(`r/${entry.name}.json is missing`)
      continue
    }
    try {
      const item = JSON.parse(readFileSync(path, 'utf8'))
      if (item.name !== entry.name) fail(`r/${entry.name}.json has name ${JSON.stringify(item.name)}`)
    } catch {
      fail(`r/${entry.name}.json is not JSON`)
    }
  }
}
if (llms && !llms.includes(`${REGISTRY_URL}{name}.json`)) {
  fail('llms.txt does not advertise the @motet namespace at REGISTRY_URL')
}
if (chatMessage) {
  try {
    const item = JSON.parse(chatMessage)
    if (item.name !== 'chat-message') fail(`r/chat-message.json has name ${JSON.stringify(item.name)}`)
  } catch {
    fail('r/chat-message.json is not JSON')
  }
}
const advertised = new Set()
for (const file of walk(out).filter((path) => path.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8')
  for (const [, name] of html.matchAll(/https:\/\/rodson\.github\.io\/motet-ui\/r\/([\w-]+)\.json/g)) {
    advertised.add(name)
  }
}
for (const name of advertised) {
  if (!existsSync(join(out, 'r', `${name}.json`))) fail(`pages advertise ${REGISTRY_URL}${name}.json but r/${name}.json is not exported`)
}
const registryFiles = walk(join(out, 'r')).filter((file) => file.endsWith('.json')).length

// Static search index, both locales.
const search = read('api/search')
if (search) {
  try {
    const index = JSON.parse(search)
    const ids = JSON.stringify(index.internalDocumentIDStore ?? index)
    for (const lang of ['en', 'zh']) {
      if (!ids.includes(`/${lang}/docs`)) fail(`search index has no ${lang} documents`)
    }
  } catch {
    fail('api/search is not JSON')
  }
}

// CSS cascade.
const cssFiles = walk(join(out, '_next')).filter((file) => file.endsWith('.css'))
if (cssFiles.length === 0) fail('no CSS in _next/')
const css = cssFiles.map((file) => readFileSync(file, 'utf8')).join('\n')

/** Layer names in order of first appearance, from blocks and order statements. */
function layerOrder(text) {
  const seen = []
  for (const [, names] of text.matchAll(/@layer\s+([^{;]+)[{;]/g)) {
    for (const name of names.split(',').map((n) => n.trim())) {
      if (name && !seen.includes(name)) seen.push(name)
    }
  }
  return seen
}

function expectOrder(order, expected, label) {
  const at = expected.map((name) => order.indexOf(name))
  const missing = expected.filter((_, i) => at[i] === -1)
  if (missing.length) return fail(`${label}: missing layer(s) ${missing.join(', ')}`)
  for (let i = 1; i < at.length; i++) {
    if (at[i] < at[i - 1]) fail(`${label}: ${expected[i]} comes before ${expected[i - 1]}`)
  }
}

if (css) {
  const order = layerOrder(css)
  expectOrder(order, ['theme', 'base', 'components', 'utilities', 'motet-states'], 'tailwind layers')
  expectOrder(
    order,
    [
      'components.motet-preflight',
      'components.motet-theme',
      'components.motet-tokens',
      'components.motet-base',
      'components.motet',
    ],
    'motet sublayers',
  )
  if (!/\.motet[\s,{[:]/.test(css)) fail('no .motet rules in CSS')
  if (!/\.motet\[data-mt-theme=["']?paper/.test(css)) fail('no Paper theme rules in CSS')
  if (!/html\[data-mt-theme=["']?obsidian/.test(css)) fail('no Obsidian chrome mapping in CSS')
}

const where = relative(process.cwd(), out) || '.'
if (failures.length) {
  console.error(`check-export: ${failures.length} problem(s) in ${where}/`)
  for (const message of failures) console.error(`  - ${message}`)
  process.exit(1)
}
console.log(
  `check-export: ${where}/ ok (pages en, zh; ${docPages} docs pages; ${registryFiles} registry file(s), ${advertised.size} advertised; llms.txt; search index; ${cssFiles.length} CSS file(s), layer order)`,
)
