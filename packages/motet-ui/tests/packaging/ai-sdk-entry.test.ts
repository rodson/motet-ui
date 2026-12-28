import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dist = (name: string) => {
  const file = join(process.cwd(), 'dist', name)
  expect(existsSync(file), `${name} is missing — run pnpm --filter motet-ui build first`).toBe(true)
  return readFileSync(file, 'utf8')
}
/** Import/require of the `ai` package itself, not ordinary words containing "ai". */
const AI_IMPORT = /(?:\bfrom\s*['"]ai['"]|\brequire\(\s*['"]ai['"]\s*\))/

describe('ai-sdk entry bundle', () => {
  it('keeps ai external to the adapter bundle only', () => {
    for (const format of ['ai-sdk.js', 'ai-sdk.cjs']) {
      expect(dist(format), format).toMatch(AI_IMPORT)
    }
    for (const format of ['index.js', 'ai.js', 'console.js', 'foundation.js']) {
      expect(dist(format), format).not.toMatch(AI_IMPORT)
    }
  })

  it('keeps the root declarations free of the adapter', () => {
    expect(dist('index.d.ts')).not.toMatch(/ai-sdk|\b(?:from|import)\s*['"]ai['"]/)
  })
})

describe('core bundle boundary', () => {
  it('proves the import pattern catches a real ai import', () => {
    expect(`export { toMotetParts } from 'ai'`).toMatch(AI_IMPORT)
    expect(`const ai = require('ai')`).toMatch(AI_IMPORT)
    expect('const aiText = "assistant"').not.toMatch(AI_IMPORT)
  })

  it('keeps ai out of every core chunk and declaration', () => {
    const distDir = join(process.cwd(), 'dist')
    const files = readdirSync(distDir).filter((name) => {
      if (name.startsWith('ai-sdk.')) return false
      return /^chunk-.*\.js$/.test(name) || /\.(cjs|d\.ts|d\.cts)$/.test(name)
    })
    expect(files.length, 'no core chunks or declarations found in dist/').toBeGreaterThan(0)
    expect(files.filter((name) => /^chunk-.*\.js$/.test(name)).length).toBeGreaterThan(0)
    for (const file of files) {
      expect(readFileSync(join(distDir, file), 'utf8'), file).not.toMatch(AI_IMPORT)
    }
  })
})
