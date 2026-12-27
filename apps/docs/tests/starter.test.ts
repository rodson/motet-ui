// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * examples/starter is a standalone, zero-setup app: it installs the published
 * package from npm, promises a one-command install that works on StackBlitz
 * without an API key or a lockfile, and makes no network calls. These tests
 * read the real files on disk (no fixtures, no mocks): a version downgrade, a
 * `file:` dependency, a Vite alias or a hidden runtime must fail the suite.
 */
const ROOT = join(import.meta.dirname, '../../..')
const STARTER = join(ROOT, 'examples/starter')

function read(...segments: string[]): string {
  const path = join(STARTER, ...segments)
  expect(existsSync(path), `${segments.join('/')} is missing`).toBe(true)
  return readFileSync(path, 'utf8')
}

describe('examples/starter/package.json', () => {
  const pkg = () =>
    JSON.parse(read('package.json')) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }

  it('installs the published 0.8.0 without a local file alias', () => {
    expect(pkg().dependencies, 'starter has no dependencies').toBeDefined()
    expect(pkg().dependencies?.['motet-ui']).toBe('^0.8.0')

    const versions = { ...pkg().dependencies, ...pkg().devDependencies }
    for (const [name, range] of Object.entries(versions)) {
      expect(range, `${name} uses a local file alias`).not.toMatch(/^file:/)
    }
  })
})

it('examples/starter/vite.config.ts resolves no alias', () => {
  const config = read('vite.config.ts')
  expect(config).not.toMatch(/alias|\bresolve\s*:/i)
})

it('examples/starter/README.md keeps the zero-setup promises', () => {
  const readme = read('README.md')
  expect(readme).toContain('npm install')
  expect(readme).toMatch(/stackblitz\.com\/github\/rodson\/motet-ui/i)
  expect(readme).toMatch(/no API key/i)
  expect(readme).toMatch(/no lockfile/i)
})

it('examples/starter/src makes no network calls or adapter imports', () => {
  const files = readdirSync(join(STARTER, 'src')).filter((file) => /\.(ts|tsx)$/.test(file))
  expect(files.length).toBeGreaterThan(0)
  for (const file of files) {
    const text = read('src', file)
    expect(text, `${file} calls fetch`).not.toContain('fetch(')
    expect(text, `${file} imports the AI SDK adapter`).not.toContain('motet-ui/ai-sdk')
  }
})

describe('examples/starter/src/ChatView.tsx shows the published API', () => {
  const chatView = () => read('src/ChatView.tsx')

  it('declares all seven ChatMessage part kinds', () => {
    for (const kind of ['text', 'process', 'plan', 'artifact', 'interjection', 'file', 'sources']) {
      expect(chatView(), `missing the ${kind} part`).toContain(`type: '${kind}'`)
    }
  })

  it('wraps the thread in Conversation and returns ToolApproval for a waiting step', () => {
    const text = chatView()
    expect(text).toContain('<Conversation')
    expect(text).toContain("status: 'waiting'")
    expect(text).toContain('<ToolApproval')
    expect(text).toContain('renderStepDetail=')
  })

  it('drives the message action bar from host-owned local state', () => {
    const text = chatView()
    for (const prop of ['onRegenerate=', 'onEdit=', 'feedback=', 'onFeedback=', 'branch=']) {
      expect(text, `missing ${prop}`).toContain(prop)
    }
    expect(text).toContain('MessageBranch')
    expect(text).toMatch(/count:\s*2\b/)
  })

  it('keeps the composer and one scripted timer', () => {
    const text = chatView()
    expect(text).toContain('<PromptComposer')
    expect(text).toContain('useState(')
    expect(text.match(/\bsetTimeout\(/g) ?? []).toHaveLength(1)
  })
})
