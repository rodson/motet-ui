import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { registryItemSchema, registrySchema } from 'shadcn/schema'
import { afterEach, describe, expect, it } from 'vitest'
import { build } from '../build.mjs'
import {
  BASE_URL,
  depName,
  importSpecifiers,
  installedFiles,
  itemPath,
  publicComponentFiles,
  readIndex,
  readItems,
  readJson,
  readTokens,
  SRC_DIR,
  TMP_DIR,
} from './helpers.mjs'

const THEME = 'motet-theme'
const THEME_URL = `${BASE_URL}/r/${THEME}.json`

describe('item shape', () => {
  it('keeps motion-reduce:animate-none next to every spinner utility', async () => {
    for (const [name, item] of Object.entries(await readItems())) {
      for (const file of item.files ?? []) {
        if (!/animate-(spin|ping)/.test(file.content)) continue
        expect(file.content, name).toContain('motion-reduce:animate-none')
      }
    }
  })


  it('validates every item against the shadcn registry-item schema', async () => {
    const items = await readItems()
    expect(Object.keys(items).length).toBeGreaterThan(40)
    for (const [name, item] of Object.entries(items)) {
      const result = registryItemSchema.safeParse(item)
      expect(result.error?.issues ?? [], name).toEqual([])
      expect(item.$schema).toBe('https://ui.shadcn.com/schema/registry-item.json')
      expect(item.name).toBe(name)
    }
  })

  it('validates the index against the shadcn registry schema and keeps it content-free', async () => {
    const index = await readIndex()
    const result = registrySchema.safeParse(index)
    expect(result.error?.issues ?? []).toEqual([])
    expect(index.$schema).toBe('https://ui.shadcn.com/schema/registry.json')
    expect(index.name).toBe('motet-ui')
    expect(index.homepage).toBe(BASE_URL)
    for (const entry of index.items) {
      for (const file of entry.files ?? []) expect(file, entry.name).not.toHaveProperty('content')
    }
    const names = index.items.map((item) => item.name)
    expect(names).toEqual([...names].sort())
  })

  it('stamps the index with the package version', async () => {
    const index = await readIndex()
    const pkg = await readJson(join(SRC_DIR, '../package.json'))
    expect(index.version).toBe(pkg.version)
  })

  it('inlines every file and gives it an explicit target inside the motet namespaces', async () => {
    for (const [name, item] of Object.entries(await readItems())) {
      for (const file of item.files ?? []) {
        expect(file.content, `${name}:${file.path}`).toBeTypeOf('string')
        expect(file.content.length).toBeGreaterThan(0)
        if (item.type === 'registry:ui') {
          expect(file.target, name).toBe(`components/motet/${name}.tsx`)
        } else {
          expect(file.target, name).toMatch(new RegExp(`^lib/motet/${name}\\.tsx?$`))
        }
      }
    }
  })

  it('emits no install-manifest.json, and no item that would shadow the index', async () => {
    const index = await readIndex()
    expect(index.items.map((item) => item.name)).not.toContain('registry')
    await expect(readFile(itemPath('install-manifest'))).rejects.toThrow()
  })
})

describe('coverage', () => {
  it('has a registry:ui item for every public component and no unexplained extras', async () => {
    const items = await readItems()
    const publicFiles = await publicComponentFiles()
    expect(publicFiles.length).toBeGreaterThan(30)
    const uiItems = Object.values(items).filter((item) => item.type === 'registry:ui')
    const byPath = new Map(uiItems.map((item) => [item.files[0].path, item]))
    for (const path of publicFiles) {
      const item = byPath.get(path)
      expect(item, path).toBeDefined()
      expect(item.categories, path).toEqual([path.split('/')[1]])
    }
    // Anything else in components/ is plumbing a public component imports.
    for (const item of uiItems.filter((item) => !publicFiles.includes(item.files[0].path))) {
      expect(item.categories, item.name).toEqual(['internal'])
    }
  })

  it('ships internal libs as registry:lib items, and no utils item', async () => {
    const items = await readItems()
    for (const name of ['portal', 'focus-trap', 'layer-stack', 'use-paint-layer', 'position', 'use-controllable-state', 'label-copy']) {
      expect(items[name]?.type, name).toBe('registry:lib')
      expect(items[name].categories).toEqual(['lib'])
    }
    expect(items).not.toHaveProperty('utils')
  })

  it('shares one label-copy helper with the three console components', async () => {
    const items = await readItems()
    expect(items['label-copy'].files[0].content).toContain('export function labelCopy')
    for (const name of ['request-log', 'playground', 'trace-timeline']) {
      expect(items[name].registryDependencies, name).toContain(`${BASE_URL}/r/label-copy.json`)
      expect(items[name].files[0].content, name).toContain('@/lib/motet/label-copy')
    }
  })

  it('keeps DEFAULT_STARTERS inside its component file', async () => {
    const items = await readItems()
    expect(items['prompt-starter-grid'].files[0].content).toContain('export const DEFAULT_STARTERS')
  })

  it('keeps DEFAULT_MODELS inside its component file', async () => {
    const items = await readItems()
    expect(items['model-selector'].files[0].content).toContain('export const DEFAULT_MODELS')
  })
})

describe('imports', () => {
  it('contains no relative import, no `../../lib/utils`, and nothing in shadcn-owned folders', async () => {
    const offenders = []
    for (const [name, item] of Object.entries(await readItems())) {
      for (const file of item.files ?? []) {
        expect(file.content, name).not.toContain('../../lib/utils')
        for (const specifier of importSpecifiers(file.content)) {
          const ok =
            !specifier.startsWith('.') &&
            !specifier.startsWith('/') &&
            specifier !== '@/lib/cn' &&
            !specifier.startsWith('@/components/ui/') &&
            (!specifier.startsWith('@/') ||
              specifier === '@/lib/utils' ||
              specifier.startsWith('@/components/motet/') ||
              specifier.startsWith('@/lib/motet/'))
          if (!ok) offenders.push(`${name} -> ${specifier}`)
        }
      }
    }
    expect(offenders).toEqual([])
  })

  it('imports cn from `@/lib/utils` wherever it is used', async () => {
    const files = Object.values(await readItems())
      .flatMap((item) => item.files ?? [])
      .filter((file) => /\bcn\(/.test(file.content))
    expect(files.length).toBeGreaterThanOrEqual(30)
    for (const file of files) expect(importSpecifiers(file.content), file.path).toContain('@/lib/utils')
  })

  it('resolves every motet import to a file the item or its dependencies install', async () => {
    const items = await readItems()
    const unresolved = []
    for (const [name, item] of Object.entries(items)) {
      const installed = installedFiles(items, name)
      for (const file of item.files ?? []) {
        for (const specifier of importSpecifiers(file.content)) {
          if (!/^@\/(components|lib)\/motet\//.test(specifier)) continue
          const path = specifier.slice(2)
          if (!installed.has(`${path}.ts`) && !installed.has(`${path}.tsx`)) {
            unresolved.push(`${name} -> ${specifier}`)
          }
        }
      }
    }
    expect(unresolved).toEqual([])
  })

  it('points registryDependencies at absolute URLs of items in this registry', async () => {
    const items = await readItems()
    for (const [name, item] of Object.entries(items)) {
      for (const url of item.registryDependencies ?? []) {
        expect(url.startsWith(`${BASE_URL}/r/`), `${name} -> ${url}`).toBe(true)
        expect(url.endsWith('.json'), `${name} -> ${url}`).toBe(true)
        expect(items[depName(url)], `${name} -> ${url}`).toBeDefined()
      }
    }
  })

  it('follows the import graph transitively (focus-trap -> layer-stack, portal -> nothing)', async () => {
    const items = await readItems()
    expect(items['focus-trap'].registryDependencies).toEqual([`${BASE_URL}/r/layer-stack.json`])
    expect(items.portal.registryDependencies ?? []).toEqual([])
    const modal = installedFiles(items, 'modal')
    for (const target of [
      'components/motet/modal.tsx',
      'components/motet/overlay-shell.tsx',
      'lib/motet/portal.tsx',
      'lib/motet/focus-trap.ts',
      'lib/motet/layer-stack.ts',
      'lib/motet/use-escape.ts',
    ]) {
      expect(modal.has(target), target).toBe(true)
    }
  })

  it('makes every component depend on motet-theme', async () => {
    for (const [name, item] of Object.entries(await readItems())) {
      if (item.type !== 'registry:ui') continue
      expect(item.registryDependencies, name).toContain(THEME_URL)
    }
  })

  it('declares the npm packages a file imports, except the ones a shadcn app already has', async () => {
    const pkg = await readJson(join(SRC_DIR, '../package.json'))
    for (const [name, item] of Object.entries(await readItems())) {
      const imported = new Set()
      for (const file of item.files ?? []) {
        for (const specifier of importSpecifiers(file.content)) {
          if (specifier.startsWith('@/')) continue
          const parts = specifier.split('/')
          imported.add(specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0])
        }
      }
      // The shadcn CLI reinstalls any dependency that carries a version, even
      // one the app already has. lucide-react ships with every shadcn app, so
      // it stays bare and the app keeps its version; the rest are pinned to
      // the range motet-ui itself builds against.
      const expected = [...imported]
        .filter((dep) => !['react', 'react-dom', 'clsx', 'tailwind-merge'].includes(dep))
        .sort()
        .map((dep) => (dep === 'lucide-react' ? dep : `${dep}@${pkg.dependencies[dep]}`))
      expect(item.dependencies ?? [], name).toEqual(expected)
    }
    expect((await readJson(itemPath('position'))).dependencies).toEqual([
      `@floating-ui/react-dom@${pkg.dependencies['@floating-ui/react-dom']}`,
    ])
    expect((await readJson(itemPath('select'))).dependencies).toEqual(['lucide-react'])
  })
})

describe('use client', () => {
  it("starts every generated module with exactly one 'use client', as the npm build's banner does", async () => {
    for (const [name, item] of Object.entries(await readItems())) {
      for (const file of item.files ?? []) {
        expect(file.content.startsWith("'use client'\n"), name).toBe(true)
        expect(file.content.match(/^\s*['"]use client['"]/gm), name).toHaveLength(1)
      }
    }
  })

  it('otherwise keeps the source text byte-for-byte apart from import specifiers', async () => {
    const items = await readItems()
    const strip = (text) =>
      text
        .replace(/^'use client'\n\n?/, '')
        .replace(/(from\s+|import\s*\(\s*|import\s+)'[^']*'/g, "$1''")
    for (const item of Object.values(items)) {
      for (const file of item.files ?? []) {
        const source = await readFile(join(SRC_DIR, file.path), 'utf8')
        expect(strip(file.content), file.path).toBe(strip(source))
      }
    }
  })
})

describe('tokens and styles', () => {
  it('maps every --mt-* token into light (Paper) and dark (Obsidian), keys without --', async () => {
    const { obsidian, paper } = await readTokens()
    expect(Object.keys(obsidian).length).toBeGreaterThan(30)
    const theme = await readJson(itemPath(THEME))
    expect(theme.type).toBe('registry:theme')
    const { light, dark, theme: shared } = theme.cssVars
    expect(shared ?? {}).toEqual({})
    const expectedDark = {}
    const expectedLight = {}
    for (const [name, value] of Object.entries(obsidian)) {
      expectedDark[name.slice(2)] = value
      // Paper inherits anything it does not override from the `.motet` block.
      expectedLight[name.slice(2)] = paper[name] ?? value
    }
    expect(dark).toEqual(expectedDark)
    expect(light).toEqual(expectedLight)
    expect(light['mt-bg-canvas']).toBe('#ffffff')
    expect(dark['mt-bg-canvas']).toBe('#09090b')
  })

  it('ships the motet-* keyframes, the five motet-* classes and the portal rule', async () => {
    const theme = await readJson(itemPath(THEME))
    // Inside `@layer components`: a top-level `@keyframes` key would land in the
    // app's `@theme inline`, where Tailwind drops keyframes no --animate-* uses.
    expect(Object.keys(theme.css)).toEqual(['@layer components'])
    const layer = theme.css['@layer components']
    // The markdown theme rules that base.css now ships are asserted explicitly
    // by the markdown registry test; this one only guards the older set.
    expect(Object.keys(layer).sort()).toEqual(expect.arrayContaining(
      [
        '@keyframes motet-cursor-pulse',
        '@keyframes motet-fade-slide-in',
        '@keyframes motet-thinking-shimmer',
        '@keyframes motet-voice-bar',
        '.motet-animate-fade-in',
        '.motet-animate-voice-bar',
        '.motet-bg-dot-grid',
        '.motet-streaming-cursor',
        '.motet-text-shimmer',
        '.motet[data-motet-portal]',
        '.motet-stack-row',
        '.motet-toolbar-row',
        '.motet-search-field',
        '.motet-reveal-inline-flex, .motet-reveal-inline',
        '.motet-display-type',
        '.motet-lead-indent',
        '.motet-plot-container',
        '@container (min-width: 28rem)',
        '@media (min-width: 40rem)',
        '@media (min-width: 64rem)',
      ].sort(),
    ))
    expect(layer['.motet-plot-container']).toEqual({ 'container-type': 'inline-size' })
    expect(layer['@container (min-width: 28rem)']).toEqual({
      '.motet-axis-tick-detail': { display: 'inline' },
      '.motet-axis-direct-label': { display: 'inline' },
    })
    expect(layer['@media (min-width: 40rem)']).not.toHaveProperty('.motet-axis-tick-detail')
    expect(layer['@media (min-width: 40rem)']).not.toHaveProperty('.motet-axis-direct-label')
    expect(layer['@media (min-width: 40rem)']['.motet-stack-row']).toEqual({
      'flex-direction': 'row',
      'align-items': 'center',
    })
    expect(layer['@media (min-width: 64rem)']['.motet-toolbar-row']).toMatchObject({ 'flex-direction': 'row' })
    expect(layer['@media (prefers-reduced-motion: reduce)']).toMatchObject({
      '.motet-text-shimmer': { animation: 'none' },
      '.motet-streaming-cursor': { animation: 'none' },
      '.motet-animate-voice-bar': { animation: 'none' },
      '.motet-animate-fade-in': { animation: 'none' },
    })
    expect(layer['.motet-streaming-cursor']).toMatchObject({
      animation: 'motet-cursor-pulse 0.9s ease-in-out infinite',
      'background-color': 'var(--mt-text-primary)',
    })
    expect(layer['@keyframes motet-cursor-pulse']).toEqual({
      '0%, 100%': { opacity: '1' },
      '50%': { opacity: '0.25' },
    })
    expect(layer['.motet[data-motet-portal]']).toEqual({
      display: 'contents',
      'background-color': 'transparent',
    })
    // The markdown rules are beyond the older set asserted above; one probe so
    // a theme without them cannot pass on the subset check alone.
    expect(layer['.motet-markdown']['white-space']).toBe('pre-line')
    expect(layer['.motet-text-shimmer'].background).toBe(
      'linear-gradient( 90deg, var(--mt-shimmer-base) 0%, var(--mt-shimmer-base) 35%, var(--mt-shimmer-peak) 50%, var(--mt-shimmer-base) 65%, var(--mt-shimmer-base) 100% )',
    )
  })

  it('keeps markdown registry item and theme css', async () => {
    const items = await readItems()
    expect(items.markdown.type).toBe('registry:ui')
    expect(items.markdown.categories).toEqual(['internal'])
    expect([...items.markdown.dependencies].sort()).toEqual(['react-markdown@^10.1.0', 'remark-gfm@^4.0.1'])
    expect(items['chat-message'].registryDependencies).toContain(`${BASE_URL}/r/markdown.json`)
    const layer = items[THEME].css['@layer components']
    expect(layer['.motet-markdown']['white-space']).toBe('pre-line')
  })

  it('references no CSS variable outside --mt-* and Tailwind internals', async () => {
    const tailwind = /^--(tw-|spacing|radius-|color-|text-|font-|leading-|tracking-|shadow-|ease-|animate-|blur-)/
    const offenders = []
    const items = await readItems()
    for (const [name, item] of Object.entries(items)) {
      const texts = [
        ...(item.files ?? []).map((file) => file.content),
        JSON.stringify(item.css ?? {}),
      ]
      for (const text of texts) {
        for (const [, variable] of text.matchAll(/var\((--[\w-]+)/g)) {
          if (!variable.startsWith('--mt-') && !tailwind.test(variable)) offenders.push(`${name}: ${variable}`)
        }
      }
    }
    expect(offenders).toEqual([])
    expect(JSON.stringify(items)).not.toContain('var(--text-primary)')
  })

  it('explains the theming mechanism at install time', async () => {
    const theme = await readJson(itemPath(THEME))
    expect(theme.docs).toMatch(/\.dark/)
  })
})

describe('base URL', () => {
  const outDir = join(TMP_DIR, 'base-url')
  const quiet = { srcDir: SRC_DIR, outDir, log: () => {} }

  afterEach(() => {
    delete process.env.REGISTRY_BASE_URL
  })

  it('reads REGISTRY_BASE_URL, ignoring a trailing slash', async () => {
    process.env.REGISTRY_BASE_URL = 'https://example.test/motet/'
    await build(quiet)
    const modal = await readJson(join(outDir, 'r/modal.json'))
    expect(modal.registryDependencies).toContain('https://example.test/motet/r/overlay-shell.json')
    expect((await readJson(join(outDir, 'r/registry.json'))).homepage).toBe('https://example.test/motet')
  })

  it('defaults to the GitHub Pages site', async () => {
    delete process.env.REGISTRY_BASE_URL
    await build(quiet)
    const modal = await readJson(join(outDir, 'r/modal.json'))
    expect(modal.registryDependencies).toContain('https://rodson.github.io/motet-ui/r/overlay-shell.json')
  })

  it('refuses a relative base URL', async () => {
    await expect(build({ ...quiet, baseUrl: 'motet-ui' })).rejects.toThrow(/absolute URL/)
  })
})
