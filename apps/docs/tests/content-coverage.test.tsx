import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  COMPONENT_GROUPS,
  COMPONENT_PAGES,
  UNWRITTEN,
  type ComponentGroup,
  type ComponentPage,
} from '@/lib/page-manifest'

/**
 * Content coverage, both directions (Task 9 rulings, "Coverage test across
 * four dispatches"):
 *
 * - no strays: every page under `content/<lang>/components/` is a manifest
 *   entry, in its group's folder;
 * - complete: written pages plus `UNWRITTEN` cover the manifest, and
 *   `UNWRITTEN` names nothing that already has a page.
 *
 * 9a wrote no component page, so `UNWRITTEN` held all 37; each later slice
 * removed the names it wrote. 9d emptied it, and "the final contract" below
 * holds it there: every manifest name has a page in both locales.
 */

// Not `new URL(…, import.meta.url)`: Vite rewrites that pattern into an asset URL.
const CONTENT = join(import.meta.dirname, '../content')
const LIB_SRC = join(import.meta.dirname, '../../../packages/motet-ui/src')
const LANGS = ['en', 'zh'] as const

/** The rulings' page inventory, spelled out so the manifest cannot drift from it. */
const RULINGS_INVENTORY: Record<ComponentGroup, string[]> = {
  foundation: [
    'ApiKeyInput',
    'Avatar',
    'Badge',
    'BrandGlyph',
    'Button',
    'Checkbox',
    'DropdownMenu',
    'Input',
    'Kbd',
    'MotetMark',
    'MotetProvider',
    'SegmentedControl',
    'Skeleton',
    'Slider',
    'Switch',
    'SurfaceCard',
    'Tabs',
    'Toast',
    'Tooltip',
    'Typography',
  ],
  ai: ['ChatMessage', 'CodeBlock', 'Conversation', 'FilePreviewPane', 'ModelSelector', 'ProcessTimeline', 'PromptComposer', 'PromptStarterGrid', 'ToolApproval'],
  console: [
    'AlertBanner',
    'Breadcrumbs',
    'DataTable',
    'EmptyState',
    'MetricCard',
    'Modal',
    'Pagination',
    'Playground',
    'RequestLog',
    'Select',
    'SlideOverDrawer',
    'TraceTimeline',
    'UsageQuotaBar',
  ],
}

/**
 * Values the group barrels export that get no page of their own. Each is
 * documented on the page named here.
 */
const NOT_PAGES: Record<string, string> = {
  DEFAULT_MODELS: 'a constant, documented on ModelSelector',
  DEFAULT_STARTERS: 'a constant, documented on PromptStarterGrid',
  MAX_STEP_DEPTH: 'a constant, documented on ProcessTimeline',
}

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

/** Value exports of a group barrel: name -> source file (without extension). */
function barrelExports(group: ComponentGroup): Map<string, { group: string; file: string }> {
  const source = readFileSync(join(LIB_SRC, `${group}.ts`), 'utf8')
  const out = new Map<string, { group: string; file: string }>()
  for (const match of source.matchAll(
    /^export\s+\{([^}]+)\}\s+from\s+'\.\/components\/([\w-]+)\/([\w-]+)'/gm,
  )) {
    for (const name of match[1].split(',').map((n) => n.trim()).filter(Boolean)) {
      out.set(name, { group: match[2], file: match[3] })
    }
  }
  return out
}

/** Every `.mdx` file under `dir`, as paths relative to `dir` without the extension. */
function mdxPages(dir: string): string[] {
  if (!existsSync(dir)) return []
  const walk = (at: string): string[] =>
    readdirSync(at).flatMap((name) => {
      const path = join(at, name)
      if (statSync(path).isDirectory()) return walk(path)
      return name.endsWith('.mdx') ? [relative(dir, path).replace(/\.mdx$/, '').split('\\').join('/')] : []
    })
  return walk(dir).sort()
}

/** Heading ids of an MDX file, in document order. */
const ids = (file: string) => [...readFileSync(file, 'utf8').matchAll(/\[#([\w-]+)\]/g)].map((m) => m[1])

function readMeta(path: string): { title?: string; pages?: string[] } | undefined {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined
}

const pageId = (page: Pick<ComponentPage, 'group' | 'slug'>) => `${page.group}/${page.slug}`

describe('page manifest', () => {
  it('holds exactly the public components the rulings list, in their groups', () => {
    for (const group of COMPONENT_GROUPS) {
      expect(COMPONENT_PAGES.filter((p) => p.group === group).map((p) => p.name)).toEqual(
        RULINGS_INVENTORY[group],
      )
    }
    expect(COMPONENT_PAGES).toHaveLength(42)
    expect(COMPONENT_GROUPS).toEqual(['foundation', 'ai', 'console'])
  })

  it('gives every page a unique kebab-case slug made from its name', () => {
    for (const page of COMPONENT_PAGES) expect(page.slug).toBe(kebab(page.name))
    const ids = COMPONENT_PAGES.map(pageId)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('maps every entry to the source file its group barrel exports it from', () => {
    for (const page of COMPONENT_PAGES) {
      const exported = barrelExports(page.group).get(page.name)
      expect(exported, `${page.name} is not exported by src/${page.group}.ts`).toEqual({
        group: page.group,
        file: page.registry,
      })
      expect(existsSync(join(LIB_SRC, 'components', page.group, `${page.registry}.tsx`))).toBe(true)
    }
  })

  it('has an entry for every value a group barrel exports, except the listed non-pages', () => {
    const named = new Set<string>(COMPONENT_PAGES.map((p) => p.name))
    for (const group of COMPONENT_GROUPS) {
      for (const name of barrelExports(group).keys()) {
        if (name in NOT_PAGES) continue
        expect(named.has(name), `${name} (src/${group}.ts) has no manifest entry`).toBe(true)
      }
    }
  })

  it('lists UNWRITTEN names once each, all from the manifest', () => {
    const named = new Set<string>(COMPONENT_PAGES.map((p) => p.name))
    expect(new Set(UNWRITTEN).size).toBe(UNWRITTEN.length)
    for (const name of UNWRITTEN) expect(named.has(name), name).toBe(true)
  })
})

describe.each(LANGS)('content/%s/components', (lang) => {
  const dir = join(CONTENT, lang, 'components')
  const pages = mdxPages(dir)
  const expected = new Map(COMPONENT_PAGES.map((p) => [pageId(p), p]))

  it('no strays: every page is a manifest entry, in its group folder', () => {
    const strays = pages.filter((page) => !expected.has(page))
    expect(strays, `pages outside the manifest in content/${lang}/components/`).toEqual([])
  })

  it('complete: written pages plus UNWRITTEN cover the manifest', () => {
    const written = new Set(pages)
    const unwritten = new Set<string>(UNWRITTEN)
    const missing = COMPONENT_PAGES.filter((p) => !written.has(pageId(p)) && !unwritten.has(p.name))
    expect(missing.map((p) => p.name), `no ${lang} page and not in UNWRITTEN`).toEqual([])
  })

  it('UNWRITTEN names nothing that already has a page', () => {
    const written = new Set(pages)
    const stale = COMPONENT_PAGES.filter(
      (p) => written.has(pageId(p)) && (UNWRITTEN as readonly string[]).includes(p.name),
    )
    expect(stale.map((p) => p.name), `remove these from UNWRITTEN in lib/page-manifest.ts`).toEqual([])
  })

  it('orders each group sidebar as the manifest does', () => {
    const written = new Set(pages)
    const groups = COMPONENT_GROUPS.filter((group) =>
      COMPONENT_PAGES.some((p) => p.group === group && written.has(pageId(p))),
    )
    if (groups.length > 0) {
      expect(readMeta(join(dir, 'meta.json'))?.pages, `content/${lang}/components/meta.json`).toEqual(groups)
    }
    for (const group of groups) {
      const order = COMPONENT_PAGES.filter((p) => p.group === group && written.has(pageId(p))).map(
        (p) => p.slug,
      )
      expect(readMeta(join(dir, group, 'meta.json'))?.pages, `content/${lang}/components/${group}/meta.json`).toEqual(
        order,
      )
    }
  })
})

describe('the final contract', () => {
  it('UNWRITTEN is empty: no page is parked', () => {
    expect(UNWRITTEN).toEqual([])
  })

  it.each(COMPONENT_GROUPS)('en and zh have the same %s pages, and they are the whole manifest group', (group) => {
    const slugs = (lang: (typeof LANGS)[number]) =>
      mdxPages(join(CONTENT, lang, 'components', group)).map((p) => p.replace(/\.mdx$/, ''))
    const expected = COMPONENT_PAGES.filter((p) => p.group === group)
      .map((p) => p.slug)
      .sort()
    expect(slugs('en')).toEqual(expected)
    expect(slugs('zh')).toEqual(expected)
  })

  it('every manifest page exists as a file in both locales', () => {
    for (const lang of LANGS) {
      for (const page of COMPONENT_PAGES) {
        expect(
          existsSync(join(CONTENT, lang, 'components', page.group, `${page.slug}.mdx`)),
          `${lang}/${pageId(page)}.mdx`,
        ).toBe(true)
      }
    }
  })
})

describe('locales', () => {
  it('en and zh have the same pages', () => {
    expect(mdxPages(join(CONTENT, 'zh'))).toEqual(mdxPages(join(CONTENT, 'en')))
  })

  it('has the four guides in both locales', () => {
    for (const lang of LANGS) {
      expect(mdxPages(join(CONTENT, lang))).toEqual(
        expect.arrayContaining(['index', 'getting-started', 'theming', 'ai-sdk']),
      )
    }
  })

  describe.each(LANGS)('content/%s/meta.json', (lang) => {
    const meta = readMeta(join(CONTENT, lang, 'meta.json'))
    const entries = (meta?.pages ?? []).filter((p) => !/^---.*---$/.test(p) && !p.startsWith('...'))
    const top = readdirSync(join(CONTENT, lang))
      .filter((name) => name.endsWith('.mdx') || statSync(join(CONTENT, lang, name)).isDirectory())
      .map((name) => name.replace(/\.mdx$/, ''))
      .sort()

    it('lists every top-level page and folder, once', () => {
      expect([...entries].sort()).toEqual(top)
    })

    it('starts with the introduction', () => {
      expect(entries[0]).toBe('index')
    })

    it('has the same structure as the English sidebar', () => {
      const en = readMeta(join(CONTENT, 'en', 'meta.json'))?.pages ?? []
      const shape = (pages: string[]) => pages.map((p) => (/^---.*---$/.test(p) ? '---' : p))
      expect(shape(meta?.pages ?? [])).toEqual(shape(en))
    })
  })
})

describe('heading ids', () => {
  /** Every `.mdx` under a locale's content folder, as a path relative to the locale root. */
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = join(dir, name)
      return statSync(full).isDirectory() ? walk(full) : name.endsWith('.mdx') ? [full] : []
    })
  const pages = walk(join(CONTENT, 'en', 'components')).map((f) => relative(join(CONTENT, 'en'), f))
  const others = walk(join(CONTENT, 'en'))
    .map((f) => relative(join(CONTENT, 'en'), f))
    .filter((f) => !f.startsWith('components/'))

  it('finds component pages in every written group', () => {
    expect(pages.length).toBeGreaterThan(0)
  })

  it.each(pages)('%s has the same [#id] sequence in en and zh', (page) => {
    const en = ids(join(CONTENT, 'en', page))
    expect(en.length, `${page} has no heading ids`).toBeGreaterThan(0)
    expect(ids(join(CONTENT, 'zh', page))).toEqual(en)
  })

  // Blocks, guides, contributing and the changelog: where a page has ids, both locales have the same ones.
  it.each(others)('%s has the same [#id] sequence in en and zh', (page) => {
    expect(ids(join(CONTENT, 'zh', page))).toEqual(ids(join(CONTENT, 'en', page)))
  })
})

describe('blocks, changelog and contributing', () => {
  const BLOCKS = ['chat-page', 'console', 'api-keys']

  it.each(LANGS)('%s has the three blocks, the changelog and the contributing page', (lang) => {
    const pages = mdxPages(join(CONTENT, lang))
    expect(pages).toEqual(expect.arrayContaining([...BLOCKS.map((b) => `blocks/${b}`), 'changelog', 'contributing']))
    expect(pages.filter((p) => p.startsWith('blocks/'))).toHaveLength(BLOCKS.length)
  })

  it.each(LANGS)('%s block pages render the block and show its source', (lang) => {
    for (const block of BLOCKS) {
      const page = readFileSync(join(CONTENT, lang, 'blocks', `${block}.mdx`), 'utf8')
      expect(page, `${lang}/${block} has a Preview`).toContain('<Preview')
      expect(page, `${lang}/${block} shows its source`).toContain(`<BlockSource name="${block}" />`)
      expect(existsSync(join(import.meta.dirname, '../components/blocks', `${block}.tsx`))).toBe(true)
    }
  })

  it('the top-level sidebar lists blocks, changelog and contributing in both locales', () => {
    for (const lang of LANGS) {
      const pages = readMeta(join(CONTENT, lang, 'meta.json'))?.pages ?? []
      expect(pages).toEqual(expect.arrayContaining(['blocks', 'changelog', 'contributing']))
    }
  })
})

describe('Agent runtimes guide', () => {
  const guide = (lang: (typeof LANGS)[number]) =>
    readFileSync(join(CONTENT, lang, 'agent-runtimes.mdx'), 'utf8')

  it.each(LANGS)('%s lists the runtime guide in the sidebar', (lang) => {
    expect(readMeta(join(CONTENT, lang, 'meta.json'))?.pages ?? []).toContain('agent-runtimes')
  })

  it.each(LANGS)('%s has the contract, custom mapper and boundaries sections', (lang) => {
    const page = guide(lang)
    for (const marker of [
      'RuntimeRecipesTurn',
      'RuntimeReducerDemo',
      '[#contract]',
      '[#custom-mapper]',
      '[#boundaries]',
      'toMotetParts',
      './ai-sdk.mdx#approval',
    ]) {
      expect(page, `content/${lang}/agent-runtimes.mdx is missing ${marker}`).toContain(marker)
    }
    expect(page).toContain(lang === 'en' ? 'One process part per turn' : '每轮回合只有一个 process 分段')
  })

  it.each(LANGS)('%s merges text deltas into the turn’s single text part', (lang) => {
    const page = guide(lang)
    expect(page, `content/${lang}/agent-runtimes.mdx must find the existing text part`).toContain(
      "const at = parts.findIndex((part) => part.type === 'text')",
    )
    expect(page, `content/${lang}/agent-runtimes.mdx must not merge into the last part`).not.toContain(
      'parts.at(-1)',
    )
  })

  it.each(LANGS)('%s documents the three runtimes with verified APIs', (lang) => {
    const page = guide(lang)
    for (const marker of [
      '[#langgraph]',
      '[#mastra]',
      '[#openai-agents]',
      'streamMode',
      'toolProgress',
      'fullStream',
      'toAISdkStream',
      'run_item_stream_event',
      'RunItem',
      'run(agent, input, { stream: true })',
      'https://docs.langchain.com/oss/javascript/langgraph/streaming',
      'https://mastra.ai/docs/agents/streaming',
      'https://openai.github.io/openai-agents-js/guides/streaming/',
    ]) {
      expect(page, `content/${lang}/agent-runtimes.mdx is missing ${marker}`).toContain(marker)
    }
  })

  it.each(LANGS)('%s has no deprecated or invented runtime APIs', (lang) => {
    const page = guide(lang)
    expect(page).not.toContain('streamEvents')
    expect(page).not.toContain('streamVNext')
    expect(page).not.toContain('pnpm add @langchain')
    expect(page).not.toContain('pnpm add @mastra')
    expect(page).not.toContain('pnpm add @openai/agents')
    expect(page).not.toContain('run(agent, { stream: true })')
  })

  it.each(LANGS)('%s documents the diff and terminal step bodies', (lang) => {
    const page = guide(lang)
    for (const marker of [
      '[#step-detail]',
      'renderStepDetail',
      'CodeBlock',
      'language="diff"',
      'highlight',
      'artifact',
      'undefined',
      './components/ai/process-timeline.mdx#custom-bodies',
    ]) {
      expect(page, `content/${lang}/agent-runtimes.mdx is missing ${marker}`).toContain(marker)
    }
  })

  it('en and zh keep the final heading id sequence', () => {
    const sequence = [
      'contract',
      'custom-mapper',
      'langgraph',
      'mastra',
      'openai-agents',
      'step-detail',
      'boundaries',
    ]
    expect(ids(join(CONTENT, 'en', 'agent-runtimes.mdx'))).toEqual(sequence)
    expect(ids(join(CONTENT, 'zh', 'agent-runtimes.mdx'))).toEqual(sequence)
  })

  it('en and zh have the same heading id sequence', () => {
    const en = ids(join(CONTENT, 'en', 'agent-runtimes.mdx'))
    expect(en.length, 'en/agent-runtimes.mdx has no heading ids').toBeGreaterThan(0)
    expect(ids(join(CONTENT, 'zh', 'agent-runtimes.mdx'))).toEqual(en)
  })

  it.each(LANGS)('%s links the runtime guide from the intro, scope and AI SDK pages', (lang) => {
    const headings = ids(join(CONTENT, lang, 'agent-runtimes.mdx'))
    for (const page of ['index.mdx', 'why-motet.mdx', 'ai-sdk.mdx']) {
      const text = readFileSync(join(CONTENT, lang, page), 'utf8')
      const links = [...text.matchAll(/\[([^\]]+)\]\(\.\/agent-runtimes\.mdx(?:#([\w-]+))?\)/g)]
      expect(links.length, `content/${lang}/${page} has no link to the runtime guide`).toBeGreaterThan(0)
      for (const [, label, anchor] of links) {
        expect(anchor, `content/${lang}/${page} links the guide without a heading id`).toBeTruthy()
        expect(headings, `content/${lang}/${page} links a missing #${anchor}`).toContain(anchor)
        if (lang === 'zh') {
          expect(label, `content/zh/${page} has an English anchor text`).toMatch(/\p{Script=Han}/u)
        } else {
          expect(label, `content/en/${page} has a Chinese anchor text`).not.toMatch(/\p{Script=Han}/u)
        }
      }
    }
    const index = readFileSync(join(CONTENT, lang, 'index.mdx'), 'utf8')
    const card = index.match(new RegExp(`<Card title="([^"]+)" href="/${lang}/docs/agent-runtimes/"`))
    expect(card?.[1], `content/${lang}/index.mdx has no Next steps card for the runtime guide`).toBeTruthy()
    if (lang === 'zh') {
      expect(card?.[1], 'the zh Next steps card has an English title').toMatch(/\p{Script=Han}/u)
    } else {
      expect(card?.[1], 'the en Next steps card has a Chinese title').not.toMatch(/\p{Script=Han}/u)
    }
  })
})

describe('AI SDK adapter guide', () => {
  // The guide documents the real mapper: one option, one process part, no `mapData`.
  const MAPPER = {
    en: [
      'The entry exports `toMotetParts(message, options?)`',
      'put into one `process` part between `interjection` and `text`',
    ],
    zh: [
      '该入口导出 `toMotetParts(message, options?)`',
      '放进 `interjection` 与 `text` 之间的一个 `process` 分段',
    ],
  } as const

  it.each(LANGS)('%s documents the mapper and the single process part', (lang) => {
    const guide = readFileSync(join(CONTENT, lang, 'ai-sdk.mdx'), 'utf8')
    for (const phrase of MAPPER[lang]) {
      expect(guide, `content/${lang}/ai-sdk.mdx`).toContain(phrase)
    }
  })

  it.each(LANGS)('%s documents preserveOrder as the default-off stream-order option', (lang) => {
    const guide = readFileSync(join(CONTENT, lang, 'ai-sdk.mdx'), 'utf8')
    expect(guide).toContain('`preserveOrder`')
    expect(guide).toContain(lang === 'en' ? 'Three options:' : '可选项有三个：')
  })

  it.each(LANGS)('%s documents the waiting-step slot exception', (lang) => {
    const guide = readFileSync(join(CONTENT, lang, 'ai-sdk.mdx'), 'utf8')
    expect(guide).toContain(
      lang === 'en' ? '`waiting` steps also call the slot' : '`waiting` 步骤即使没有主体也会调用该插槽',
    )
  })

  it.each(LANGS)('%s no longer carries the old mapData notice', (lang) => {
    const guide = readFileSync(join(CONTENT, lang, 'ai-sdk.mdx'), 'utf8')
    expect(guide, `content/${lang}/ai-sdk.mdx`).not.toContain('mapData')
  })

  const RECIPE = {
    en: ['`toMotetParts` stays exactly as it is', 'write the decision back to your own runtime'],
    zh: ['`toMotetParts` 完全不变', '把决定写回你自己的 runtime'],
  } as const

  it.each(LANGS)('%s has the renderStepDetail approval recipe with the same heading id', (lang) => {
    const guide = readFileSync(join(CONTENT, lang, 'ai-sdk.mdx'), 'utf8')
    expect(guide, `content/${lang}/ai-sdk.mdx`).toContain('[#approval]')
    for (const phrase of RECIPE[lang]) expect(guide, phrase).toContain(phrase)
    for (const marker of ['renderStepDetail', 'toMotetParts(message)', 'ToolApproval', 'onApprove', 'onDeny']) {
      expect(guide, `content/${lang}/ai-sdk.mdx is missing ${marker}`).toContain(marker)
    }
  })
})

describe('MotetProvider nested labels', () => {
  const page = (lang: (typeof LANGS)[number]) =>
    readFileSync(join(CONTENT, lang, 'components', 'foundation', 'motet-provider.mdx'), 'utf8')

  const FALLBACK = {
    en: 'A nested provider without `labels` falls back to the English defaults instead of inheriting the outer labels.',
    zh: '未传 `labels` 的嵌套 Provider 会回落到英文默认值，不继承外层的 labels。',
  } as const

  it.each(LANGS)('%s documents the nested provider label fallback', (lang) => {
    expect(page(lang), `content/${lang}/components/foundation/motet-provider.mdx`).toContain(FALLBACK[lang])
  })

  it.each(LANGS)('%s states that plurals and templated words are composed from labels', (lang) => {
    expect(page(lang), `content/${lang}/components/foundation/motet-provider.mdx`).toContain(
      lang === 'en' ? 'Plural and templated words' : '复数与模板词',
    )
  })

  it.each(LANGS)('%s states that aria-labels are covered by provider labels', (lang) => {
    expect(page(lang), `content/${lang}/components/foundation/motet-provider.mdx`).toContain(
      lang === 'en' ? 'aria-labels are part of the same map' : 'aria-label 也在同一份映射里',
    )
  })

  it('zh states the fallback in Chinese, without copying the English sentence', () => {
    const zh = page('zh')
    expect(zh).not.toContain(FALLBACK.en)
    // A paraphrase that kept English function words would pass the exact-string check.
    expect(zh).not.toMatch(/\binstead of inheriting\b|\bA nested provider\b/i)
    const han = (FALLBACK.zh.match(/\p{Script=Han}/gu) ?? []).length
    expect(han / FALLBACK.zh.length, 'the zh fallback sentence is not Chinese').toBeGreaterThan(0.3)
  })
})

describe('zh block frontmatter', () => {
  it('translates every block title instead of copying English', () => {
    const dir = join(CONTENT, 'zh', 'blocks')
    const pages = mdxPages(dir)
    expect(pages.length).toBeGreaterThan(0)
    for (const page of pages) {
      const text = readFileSync(join(dir, `${page}.mdx`), 'utf8')
      const title = text.match(/^title:\s*(.+)$/m)?.[1] ?? ''
      expect(title, `content/zh/blocks/${page}.mdx`).toMatch(/\p{Script=Han}/u)
      const en = readFileSync(join(CONTENT, 'en', 'blocks', `${page}.mdx`), 'utf8').match(/^title:\s*(.+)$/m)?.[1]
      expect(title, `content/zh/blocks/${page}.mdx copies the en title`).not.toBe(en)
    }
  })
})

describe('End-to-end recipes', () => {
  const RECIPES = ['full-chat', 'custom-runtime', 'console-data'] as const

  it.each(LANGS)('%s has the three recipe pages and lists them in the sidebar', (lang) => {
    const pages = mdxPages(join(CONTENT, lang))
    for (const recipe of RECIPES) {
      expect(pages, `${lang} is missing recipes/${recipe}.mdx`).toContain(`recipes/${recipe}`)
    }
    const meta = readMeta(join(CONTENT, lang, 'recipes', 'meta.json'))
    expect(meta?.pages, `${lang}/recipes/meta.json is missing`).toEqual([...RECIPES])
    expect(readMeta(join(CONTENT, lang, 'meta.json'))?.pages).toContain('recipes')
  })

  it.each(RECIPES)('%s keeps the same heading id sequence in en and zh', (recipe) => {
    const en = ids(join(CONTENT, 'en', 'recipes', `${recipe}.mdx`))
    expect(en.length, `en/recipes/${recipe}.mdx has no heading ids`).toBeGreaterThan(0)
    expect(ids(join(CONTENT, 'zh', 'recipes', `${recipe}.mdx`))).toEqual(en)
  })

  it.each(LANGS)('%s links every recipe from llms.txt', (lang) => {
    const llms = readFileSync(join(import.meta.dirname, '../public/llms.txt'), 'utf8')
    for (const recipe of RECIPES) {
      expect(llms, `llms.txt is missing ${lang}/docs/recipes/${recipe}/`).toContain(
        `https://rodson.github.io/motet-ui/${lang}/docs/recipes/${recipe}/`,
      )
    }
  })

  it.each(LANGS)('%s introduction links the recipes', (lang) => {
    const intro = readFileSync(join(CONTENT, lang, 'index.mdx'), 'utf8')
    expect(intro).toContain(`/${lang}/docs/recipes/full-chat/`)
  })
})
