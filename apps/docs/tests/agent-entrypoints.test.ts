// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * Coding agents discover Motet through AGENTS.md, the agent skill and
 * llms.txt. These tests read the real files on disk (no fixtures, no mocks):
 * a missing entrypoint, a dropped `@motet` namespace, or an invented docs URL
 * must fail the docs test suite.
 */
const ROOT = join(import.meta.dirname, '../../..')
const DOCS = join(ROOT, 'apps/docs')
const REGISTRY_INDEX = 'https://rodson.github.io/motet-ui/r/registry.json'
const NAMESPACE_CONFIG = '"@motet": "https://rodson.github.io/motet-ui/r/{name}.json"'
const NAMESPACE_ADD = 'npx shadcn@latest add @motet/chat-message'

function read(...segments: string[]): string {
  const path = join(ROOT, ...segments)
  expect(existsSync(path), `${segments.join('/')} is missing`).toBe(true)
  return readFileSync(path, 'utf8')
}

const ENTRYPOINTS = ['AGENTS.md', 'skills/motet/SKILL.md', 'apps/docs/public/llms.txt'] as const
const RUNTIME_GUIDES = [
  'https://rodson.github.io/motet-ui/en/docs/agent-runtimes/',
  'https://rodson.github.io/motet-ui/zh/docs/agent-runtimes/',
] as const
const RUNTIME_PACKAGES = ['@langchain/langgraph', '@mastra/core', '@openai/agents'] as const
const RUNTIME_GUIDE_FILES = [
  'apps/docs/content/en/agent-runtimes.mdx',
  'apps/docs/content/zh/agent-runtimes.mdx',
] as const
/** The agent-facing entrypoints, the docs package manifest and the two runtime guides. */
const INSTALL_COMMAND_FILES = [
  ...ENTRYPOINTS,
  'apps/docs/package.json',
  ...RUNTIME_GUIDE_FILES,
] as const

/** Shell commands, with `\`-continued lines kept whole so flags and package names still meet. */
const logicalLines = (text: string) => text.replace(/\\\s*\r?\n\s*/g, ' ').split(/\r?\n/)

/** Install/create commands, allowing `--filter` and other option tokens before the verb. */
const installCommands = (text: string) =>
  logicalLines(text).filter((line) =>
    /(?:pnpm|npm|yarn|bun|npx)\s+(?:\S+\s+){0,8}?(?:add|install|i|create)\b/.test(line),
  )

/** Runtime packages named by an install command; empty means the text is clean. */
const runtimeInstalls = (text: string) =>
  RUNTIME_PACKAGES.filter((name) => installCommands(text).some((command) => command.includes(name)))

describe.each(ENTRYPOINTS)('%s', (file) => {
  it('states the @motet namespace, the registry index and the no-runtime boundary', () => {
    const text = read(file)
    expect(text.trim().length).toBeGreaterThan(0)
    expect(text).toContain('@motet')
    expect(text).toContain(REGISTRY_INDEX)
    expect(text).toMatch(/no chat runtime/i)
    expect(text).toMatch(/no adapter in the core/i)
    expect(text).toContain('motet-ui/ai-sdk')
  })

  it('points at the runtime guide in both locales', () => {
    for (const url of RUNTIME_GUIDES) {
      expect(read(file), `${file} is missing ${url}`).toContain(url)
    }
  })

  it('points at the upgrade guide and the 0.x stability policy', () => {
    const text = read(file)
    expect(text).toContain('https://rodson.github.io/motet-ui/en/docs/getting-started/#upgrading')
    expect(text).toMatch(/[Uu]pgrading|升级/)
    expect(text).toContain('pnpm update motet-ui --latest')
    expect(text).toMatch(/every installed item|re-add each installed item|已安装的每个条目/)
  })
})

describe('AGENTS.md', () => {
  const agents = () => read('AGENTS.md')

  it('maps the monorepo and the checks a change has to pass', () => {
    for (const marker of [
      'packages/motet-ui',
      'apps/docs',
      'registry/',
      'pnpm typecheck',
      'pnpm lint',
      'pnpm test',
      'pnpm registry:build',
      'pnpm --filter docs build',
    ]) {
      expect(agents(), `AGENTS.md is missing ${marker}`).toContain(marker)
    }
  })

  it('documents both install routes and the namespace config', () => {
    expect(agents()).toContain('pnpm add motet-ui')
    expect(agents()).toContain('npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json')
    expect(agents()).toContain(NAMESPACE_CONFIG)
    expect(agents()).toContain(NAMESPACE_ADD)
  })

  it('keeps en/zh content in sync and forbids a runtime in the library', () => {
    expect(agents()).toMatch(/en.*zh|English.*Chinese/is)
    expect(agents()).toMatch(/no chat runtime/i)
    expect(agents()).toMatch(/no AI SDK dependency in the core entries/i)
    expect(agents()).toContain('motet-ui/ai-sdk')
    expect(agents()).toMatch(/never|do not|must not/i)
  })
})

describe('skills/motet/SKILL.md', () => {
  const skill = () => read('skills/motet/SKILL.md')

  it('has a name and description in YAML frontmatter', () => {
    expect(skill()).toMatch(/^---\n/)
    expect(skill()).toMatch(/^name:\s*motet$/m)
    expect(skill()).toMatch(/^description:\s*\S/m)
  })

  it('gives both install routes, theming, the mapper and where props live', () => {
    expect(skill()).toContain('pnpm add motet-ui')
    expect(skill()).toContain(NAMESPACE_CONFIG)
    expect(skill()).toContain(NAMESPACE_ADD)
    expect(skill()).toMatch(/theming|data-mt-theme|MotetProvider|\.dark/i)
    expect(skill()).toMatch(/mapper|ai-sdk/i)
    expect(skill()).toContain('motet-ui/ai-sdk')
    expect(skill()).toMatch(/\/en\/docs\/components\//)
  })

  it('states the optional AI SDK peer range, the favicon exception and the tokenizer', () => {
    expect(skill()).toContain('^7.1.5')
    expect(skill()).toContain('favicon')
    expect(skill()).toContain('tokenizer')
  })
})

describe('apps/docs/public/llms.txt', () => {
  const llms = () => read('apps/docs/public/llms.txt')

  it('follows the llmstxt.org shape with grouped links', () => {
    expect(llms()).toMatch(/^# Motet\n/m)
    expect(llms()).toMatch(/^> /m)
    expect(llms()).toMatch(/^## /m)
    expect(llms()).toMatch(/^- \[.+\]\(https:\/\/rodson\.github\.io\/motet-ui\/.+\)/m)
  })

  it('links the en and zh guides that the static export actually serves', () => {
    for (const lang of ['en', 'zh']) {
      for (const page of ['getting-started/', 'why-motet/', 'ai-sdk/', 'theming/']) {
        expect(llms(), `${lang}/${page}`).toContain(`https://rodson.github.io/motet-ui/${lang}/docs/${page}`)
      }
    }
    expect(llms()).toContain(REGISTRY_INDEX)
  })

  it('llms.txt links both locales of the runtime guide', () => {
    for (const url of RUNTIME_GUIDES) {
      expect(llms(), url).toContain(url)
    }
  })

  it('invents no docs URL: every linked guide has an MDX page in that locale', () => {
    const links = [...llms().matchAll(/https:\/\/rodson\.github\.io\/motet-ui\/(en|zh)\/docs\/([\w/-]*)/g)]
    expect(links.length).toBeGreaterThan(0)
    for (const [, lang, slug] of links) {
      const page = slug.replace(/\/$/, '') || 'index'
      expect(
        existsSync(join(DOCS, 'content', lang, `${page}.mdx`)),
        `${lang}/docs/${slug} has no content/${lang}/${page}.mdx`,
      ).toBe(true)
    }
  })

  it('carries both install commands, the boundaries and the rendering exceptions', () => {
    expect(llms()).toContain('pnpm add motet-ui')
    expect(llms()).toContain('npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json')
    expect(llms()).toContain(NAMESPACE_ADD)
    expect(llms()).toMatch(/Tailwind CSS v4/i)
    expect(llms()).toMatch(/mutually exclusive/i)
    expect(llms()).toMatch(/no chat runtime/i)
    expect(llms()).toMatch(/no adapter in the core/i)
    expect(llms()).toContain('motet-ui/ai-sdk')
    expect(llms()).toContain('favicon')
    expect(llms()).toContain('tokenizer')
  })
})

/**
 * Negative fixture, kept only in this test: a filtered install command split
 * over several `\`-continued lines. It must never be written into an
 * entrypoint, a guide or a package.json.
 */
const MULTILINE_RUNTIME_INSTALL = [
  'pnpm --filter docs add \\',
  '  @langchain/langgraph \\',
  '  @mastra/core \\',
  '  @openai/agents',
].join('\n')

/** Another test-only fixture: six option tokens before the verb. */
const MANY_FLAGS_RUNTIME_INSTALL =
  'pnpm --filter docs --workspace-root --reporter append-only --ignore-scripts add @mastra/core'

describe('install-command guard', () => {
  it('scans both runtime guides as command sources', () => {
    for (const file of RUNTIME_GUIDE_FILES) {
      expect(INSTALL_COMMAND_FILES, `${file} is not scanned`).toContain(file)
      expect(read(file).length).toBeGreaterThan(0)
      expect(runtimeInstalls(read(file)), `${file} installs a runtime package`).toEqual([])
    }
  })

  it('flags a multi-line, filtered install command in a test-only fixture', () => {
    expect(runtimeInstalls(MULTILINE_RUNTIME_INSTALL)).toEqual([...RUNTIME_PACKAGES])
    expect(runtimeInstalls('pnpm --filter docs add motet-ui')).toEqual([])
  })

  it('flags an install command with many option tokens before the verb', () => {
    expect(installCommands(MANY_FLAGS_RUNTIME_INSTALL)).toContain(MANY_FLAGS_RUNTIME_INSTALL)
    expect(runtimeInstalls(MANY_FLAGS_RUNTIME_INSTALL)).toEqual(['@mastra/core'])
  })
})

it('no third-party runtime dependency or install command', () => {
  const pkg = JSON.parse(read('apps/docs/package.json')) as {
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
  }
  const deps = { ...pkg.dependencies, ...pkg.devDependencies }
  for (const name of RUNTIME_PACKAGES) {
    expect(deps, `apps/docs depends on ${name}`).not.toHaveProperty(name)
  }

  for (const file of INSTALL_COMMAND_FILES) {
    expect(runtimeInstalls(read(file)), `${file} installs a runtime package`).toEqual([])
  }
})

describe.each(['en', 'zh'])('content/%s/getting-started.mdx', (lang) => {
  const page = () => read('apps/docs/content', lang, 'getting-started.mdx')

  it('documents the registry namespace and the machine-readable index', () => {
    expect(page()).toContain('[#registry-namespace]')
    expect(page()).toContain(NAMESPACE_CONFIG)
    expect(page()).toContain(NAMESPACE_ADD)
    expect(page()).toContain(REGISTRY_INDEX)
    expect(page()).toContain('npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json')
  })

  it('documents upgrading and the 0.x stability policy', () => {
    expect(page()).toContain('[#upgrading]')
    expect(page()).toContain('--overwrite')
    expect(page()).toContain('CHANGELOG.md')
    expect(page()).toContain('pnpm update motet-ui --latest')
    expect(page()).toMatch(/every installed item|已安装的每个条目/)
  })
})

describe.each(['en', 'zh'])('content/%s/ai-sdk.mdx', (lang) => {
  const page = () => read('apps/docs/content', lang, 'ai-sdk.mdx')

  it('states the adapter part order and its answer/text rule', () => {
    expect(page()).toContain('`file` → `plan` → `artifact` → `interjection` → `process` → `text` → `sources`')
    expect(page()).toContain('`rules.answer`')
    expect(page()).not.toMatch(/at the front of the message|消息最前面的一个/)
  })
})

describe('check-export.mjs', () => {
  const script = join(DOCS, 'scripts/check-export.mjs')
  let tmp: string
  const run = () => spawnSync(process.execPath, [script, tmp], { encoding: 'utf8' })

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'motet-llms-export-'))
  })
  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  it('fails an export whose llms.txt is missing, empty or without the registry index', () => {
    expect(run().stderr).toContain('missing llms.txt')

    writeFileSync(join(tmp, 'llms.txt'), '\n')
    expect(run().stderr).toContain('llms.txt is empty')

    writeFileSync(join(tmp, 'llms.txt'), '# Motet\n')
    expect(run().stderr).toContain('llms.txt does not link the registry index')

    writeFileSync(join(tmp, 'llms.txt'), readFileSync(join(DOCS, 'public/llms.txt')))
    expect(run().stderr).not.toContain('missing llms.txt')
    expect(run().stderr).not.toContain('llms.txt is empty')
    expect(run().stderr).not.toContain('llms.txt does not link the registry index')
  })

  it('fails an export whose registry index has no version', () => {
    writeFileSync(join(tmp, 'llms.txt'), readFileSync(join(DOCS, 'public/llms.txt')))
    mkdirSync(join(tmp, 'r'))
    writeFileSync(join(tmp, 'r/registry.json'), '{"name":"motet-ui","items":[]}')
    expect(run().stderr).toContain('r/registry.json has no version')
  })

  it('fails an export whose registry index version does not match the package', () => {
    writeFileSync(join(tmp, 'llms.txt'), readFileSync(join(DOCS, 'public/llms.txt')))
    mkdirSync(join(tmp, 'r'))
    writeFileSync(join(tmp, 'r/registry.json'), '{"name":"motet-ui","version":"0.1.0","items":[]}')
    expect(run().stderr).toContain('does not match package version')
  })

  it('fails an export whose index lists an item that was not exported', () => {
    writeFileSync(join(tmp, 'llms.txt'), readFileSync(join(DOCS, 'public/llms.txt')))
    mkdirSync(join(tmp, 'r'))
    writeFileSync(join(tmp, 'r/registry.json'), '{"name":"motet-ui","version":"0.8.1","items":[{"name":"ghost"}]}')
    expect(run().stderr).toContain('r/ghost.json is missing')
  })

  it('fails when the exported llms.txt drops the namespace URL template', () => {
    const llms = readFileSync(join(DOCS, 'public/llms.txt'), 'utf8').replace(
      '"@motet": "https://rodson.github.io/motet-ui/r/{name}.json"',
      '"@motet": "https://example.test/{name}.json"',
    )
    writeFileSync(join(tmp, 'llms.txt'), llms)
    expect(run().stderr).toContain('@motet namespace')
  })
})
