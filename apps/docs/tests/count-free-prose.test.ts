// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Exact counts belong in machine-readable surfaces: `r/registry.json`,
 * `check-export.mjs`'s output, `page-manifest.ts` and the coverage inventory.
 * Prose that quotes a count goes stale the next time a component is added —
 * `packages/motet-ui/README.md` already shipped a stale "39 / 20-9-10".
 * These files must stay count-free.
 */
const ROOT = join(import.meta.dirname, '../../..')
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8')

const PROSE_FILES = [
  'AGENTS.md',
  'skills/motet/SKILL.md',
  'apps/docs/public/llms.txt',
  'README.md',
  'README.zh-CN.md',
  'packages/motet-ui/README.md',
  'apps/docs/content/en/index.mdx',
  'apps/docs/content/zh/index.mdx',
  'apps/docs/content/en/getting-started.mdx',
  'apps/docs/content/zh/getting-started.mdx',
  'apps/docs/content/en/contributing.mdx',
  'apps/docs/content/zh/contributing.mdx',
] as const

const STALE_PHRASES = [
  '42 components',
  '42 monochrome',
  '39 in three groups',
  '65 items',
  '65 registry items',
  '20 foundation, 9 AI',
  '全部 42 个组件',
  '共 42 个组件',
  '三组共 42',
  '全部 65 个条目',
  '13 console component pages',
  '13 个控制台组件页',
] as const

describe.each(PROSE_FILES)('%s stays count-free', (file) => {
  it('quotes no component or registry counts', () => {
    const text = read(file)
    for (const phrase of STALE_PHRASES) {
      expect(text, `${file} quotes "${phrase}"; counts belong in the generated surfaces`).not.toContain(phrase)
    }
  })
})
