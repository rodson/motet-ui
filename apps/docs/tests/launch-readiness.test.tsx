import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { FrameworkProvider } from 'fumadocs-core/framework'
import { describe, expect, it } from 'vitest'
import HomePage from '@/app/[lang]/page'
import { getHomeCopy } from '@/lib/home-copy'
import { COMPONENT_PAGES } from '@/lib/page-manifest'

/**
 * Launch-facing facts that previously drifted after a release: the eyebrow,
 * security table, bug template, link-preview copy, first-screen links and the
 * component names on the home page. These read the real files, so a release
 * that forgets one of them fails the docs suite.
 */
const ROOT = join(import.meta.dirname, '../../..')
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8')
const version: string = JSON.parse(read('packages/motet-ui/package.json')).version
const minor = version.split('.').slice(0, 2).join('.')
const DESCRIPTION =
  "React components for an agent product's two front ends — the chat and the console — drawn from one set of typed parts. No chat runtime; scoped CSS; an optional AI SDK adapter entry."
const DESCRIPTION_ZH = '面向 AI agent 产品两个前端的 React 组件：聊天界面与开发者控制台，都由同一组带类型的片段绘制。不带聊天运行时，样式限定在 .motet 内；另提供可选的 AI SDK 适配入口。'
const STARTER_URL = 'https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter'
const EN_HOME = 'https://rodson.github.io/motet-ui/en/'
const ZH_HOME = 'https://rodson.github.io/motet-ui/zh/'

const EN_DESCRIPTION_FILES = [
  'packages/motet-ui/package.json',
  'packages/motet-ui/README.md',
  'apps/docs/public/index.html',
  'apps/docs/public/llms.txt',
  'apps/docs/app/[lang]/layout.tsx',
  'apps/docs/content/en/index.mdx',
]

describe('release metadata stays in sync', () => {
  it.each(['en', 'zh'])('the %s home eyebrow carries no version string', (lang) => {
    expect(getHomeCopy(lang).eyebrow).not.toMatch(/v\d+\.\d+/)
  })

  it('the security table supports the released minor', () => {
    expect(read('SECURITY.md')).toContain(`| ${minor}.x | Yes |`)
  })

  it('the bug template asks for a version without hardcoding one', () => {
    const text = read('.github/ISSUE_TEMPLATE/bug_report.yml')
    expect(text).toContain('id: version')
    expect(text).not.toContain('placeholder:')
  })

  it('link-preview copy describes the current home headline', () => {
    const title = getHomeCopy('en').title
    expect(read('apps/docs/public/index.html')).toContain(title)
    expect(read('apps/docs/app/[lang]/layout.tsx')).toContain(title)
  })

  it('the home headline names both front ends, in both locales', () => {
    expect(getHomeCopy('en').title).toMatch(/console/i)
    expect(getHomeCopy('zh').title).toMatch(/控制台/)
  })
})

describe('one description, no dependency-count ambiguity', () => {
  it.each(EN_DESCRIPTION_FILES)('%s carries the released description', (file) => {
    expect(read(file)).toContain(DESCRIPTION)
  })

  it('the English README leads with the same description', () => {
    expect(read('README.md').split('\n')[6]).toBe(DESCRIPTION)
  })

  it.each(['README.zh-CN.md', 'apps/docs/content/zh/index.mdx'])('%s carries the Chinese description', (file) => {
    expect(read(file).replace(/`/g, '')).toContain(DESCRIPTION_ZH)
  })

  it('the agent-facing entrypoints lead with the two front ends', () => {
    for (const file of ['AGENTS.md', 'skills/motet/SKILL.md']) {
      expect(read(file), `${file} does not name the two front ends`).toMatch(/two front ends/i)
    }
  })

  it('no public-facing file still claims a single dependency', () => {
    const files = [
      'README.md',
      'README.zh-CN.md',
      ...EN_DESCRIPTION_FILES,
      'apps/docs/content/zh/index.mdx',
      'apps/docs/content/en/why-motet.mdx',
      'apps/docs/content/zh/why-motet.mdx',
      'apps/docs/lib/home-copy.ts',
    ]
    for (const file of files) {
      expect(read(file), `${file} still says "one dependency"`).not.toMatch(/One dependency|one dependency|一个依赖/i)
    }
  })
})

describe('positioning content', () => {
  const headingIds = (file: string) => [...read(file).matchAll(/\[#([\w-]+)\]/g)].map((m) => m[1])

  it.each(['en', 'zh'])('%s why-motet covers capabilities, questions and next steps', (lang) => {
    const ids = headingIds(`apps/docs/content/${lang}/why-motet.mdx`)
    for (const id of ['capabilities', 'faq', 'whats-next']) {
      expect(ids, `${lang}/why-motet.mdx is missing [#${id}]`).toContain(id)
    }
  })

  it('why-motet keeps the same heading id sequence in both locales', () => {
    expect(headingIds('apps/docs/content/en/why-motet.mdx')).toEqual(
      headingIds('apps/docs/content/zh/why-motet.mdx'),
    )
  })

  it.each(['en', 'zh'])('%s upgrading prose stays version-free', (lang) => {
    expect(read(`apps/docs/content/${lang}/getting-started.mdx`)).not.toMatch(/\^0\.\d+\.\d+/)
  })

  it('English component prose carries no Chinese strings', () => {
    expect(read('apps/docs/content/en/components/ai/process-timeline.mdx')).not.toMatch(/\p{Script=Han}/u)
  })

  it('Chinese component prose carries no English copy strings', () => {
    expect(read('apps/docs/content/zh/components/console/modal.mdx')).not.toContain('The secret is shown once')
  })

  it.each(['en', 'zh'])('%s home copy explains why in its own language', (lang) => {
    const copy = getHomeCopy(lang) as unknown as { why?: { heading: string; items: unknown[] } }
    expect(copy.why?.items, `${lang} home has no why section`).toHaveLength(3)
    expect(copy.why?.heading).toMatch(lang === 'zh' ? /\p{Script=Han}/u : /^[\x00-\x7F]+$/u)
  })
})

describe('launch and recipe accuracy', () => {
  const launch = (file: string) => read('docs/launch', file)
  const recipes = (lang: string, file: string) => read('apps/docs/content', lang, 'recipes', file)

  it('launch drafts link only to drafts that exist', () => {
    const dir = join(ROOT, 'docs/launch')
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
      for (const [, target] of launch(file).matchAll(/\]\(\.\/([\w.-]+\.md)\)/g)) {
        expect(existsSync(join(dir, target)), `${file} links a missing ${target}`).toBe(true)
      }
    }
  })

  it('launch drafts quote no token count that can go stale', () => {
    for (const file of ['2026-12-30-scoped-styles.en.md', '2026-12-30-scoped-styles.zh-CN.md']) {
      expect(launch(file), `${file} claims ~50 tokens`).not.toMatch(/[~约]\s*50/)
    }
  })

  it.each(['en', 'zh'])('%s console recipe keeps component labels on the component', (lang) => {
    const page = recipes(lang, 'console-data.mdx')
    expect(page).toContain('labels={{ detailLabel:')
    const provider = page.split('\n').find((line) => line.includes('<MotetProvider'))
    expect(provider, `${lang} has no MotetProvider example`).toBeTruthy()
    expect(provider).toContain('waiting')
    expect(provider).not.toContain('detailLabel')
  })

  it.each(['en', 'zh'])('%s chat recipe claims only what the example runs', (lang) => {
    const page = recipes(lang, 'full-chat.mdx')
    expect(page).toMatch(lang === 'zh' ? /前两步/ : /first two steps/)
    expect(page).not.toMatch(/first three steps|前三步/)
    expect(page).toContain('ai@7.1.5')
    expect(page).toContain('@ai-sdk/react@4.0.201')
  })

  it.each(['en', 'zh'])('%s runtime recipe separates the default order from preserveOrder', (lang) => {
    expect(recipes(lang, 'custom-runtime.mdx')).toMatch(/preserveOrder/)
  })
})

describe('first-screen links and showcase', () => {
  const firstScreen = (file: string) => read(file).split('\n').slice(0, 24).join('\n')

  it('the English README sends "Live docs & demo" to the live demo and the starter to StackBlitz', () => {
    const head = firstScreen('README.md')
    expect(head).toContain(`[Live docs & demo](${EN_HOME})`)
    expect(head).toContain(`[Starter app](${STARTER_URL})`)
  })

  it('the Chinese README does the same in Chinese', () => {
    const head = firstScreen('README.zh-CN.md')
    expect(head).toContain(`[在线文档与演示](${ZH_HOME})`)
    expect(head).toContain(`[可运行的示例](${STARTER_URL})`)
  })

  it.each(['README.md', 'README.zh-CN.md'])('%s lists the examples instead of an empty showcase', (file) => {
    const text = read(file)
    expect(text).not.toMatch(/The list is currently empty\.|目前还是空的/)
    expect(text).toContain('./examples/starter/')
    expect(text).toContain('./examples/ai-sdk-chat/')
  })
})

describe('home page component cards', () => {
  const expected = COMPONENT_PAGES.map((page) => page.name).sort()

  it.each(['en', 'zh'])('%s lists every exported component exactly once', (lang) => {
    const names = getHomeCopy(lang).groups.items.flatMap((group) => group.components)
    expect(new Set(names).size).toBe(names.length)
    expect(names.sort()).toEqual(expected)
  })
})

describe('home page starter link', () => {
  const renderHome = async (lang: string) => {
    const page = await HomePage({ params: Promise.resolve({ lang }) })
    return render(
      <FrameworkProvider
        usePathname={() => `/${lang}/`}
        useParams={() => ({ lang })}
        useRouter={() => ({ push: () => {}, refresh: () => {} })}
      >
        {page}
      </FrameworkProvider>,
    )
  }

  it.each(['en', 'zh'])('%s links to the runnable starter', async (lang) => {
    const label = getHomeCopy(lang).starter
    expect(label).toBeTruthy()
    const { unmount } = await renderHome(lang)
    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', STARTER_URL)
    unmount()
  })
})
