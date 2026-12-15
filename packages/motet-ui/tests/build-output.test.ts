import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const packageRoot = process.cwd()
const entries = ['index', 'foundation', 'ai', 'console']

beforeAll(() => {
  execFileSync('pnpm', ['build'], { cwd: packageRoot, stdio: 'pipe' })
}, 120_000)

describe('build output', () => {
  it('starts every module with the client directive', () => {
    for (const entry of entries) {
      for (const file of [`${entry}.js`, `${entry}.cjs`]) {
        const source = readFileSync(join(packageRoot, 'dist', file), 'utf8')
        expect(source.split('\n')[0]).toBe("'use client'")
      }
    }
  })

  it('emits the stylesheet', () => {
    expect(existsSync(join(packageRoot, 'dist', 'styles.css'))).toBe(true)
  })

  it('loads through both module formats', async () => {
    const esm = await import(join(packageRoot, 'dist/index.js'))
    const cjs = await import(join(packageRoot, 'dist/index.cjs'))

    expect(typeof esm.cn).toBe('function')
    expect(typeof cjs.cn).toBe('function')
  })

  it('loads the CJS entry with createRequire', () => {
    const cjs = createRequire(import.meta.url)(join(packageRoot, 'dist/index.cjs'))

    expect(typeof cjs.cn).toBe('function')
    expect(typeof cjs.ChatMessage).not.toBe('undefined')
  })
})
