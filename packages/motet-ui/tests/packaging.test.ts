import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const packageRoot = process.cwd()
const manifest = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
  exports: Record<string, string | Record<string, string>>
  peerDependencies: Record<string, string>
  sideEffects: string[]
}

describe('package manifest', () => {
  it('resolves every subpath to types, ESM and CJS builds', () => {
    for (const subpath of ['.', './foundation', './ai', './console']) {
      expect(manifest.exports[subpath]).toEqual({
        types: expect.stringMatching(/^\.\/dist\/.+\.d\.ts$/),
        import: expect.stringMatching(/^\.\/dist\/.+\.js$/),
        require: expect.stringMatching(/^\.\/dist\/.+\.cjs$/),
      })
    }
  })

  it('exports the compiled stylesheet', () => {
    expect(manifest.exports['./styles.css']).toBe('./dist/styles.css')
  })

  it('declares React as a peer at >=18 and keeps CSS side-effectful', () => {
    expect(manifest.peerDependencies.react).toBe('>=18')
    expect(manifest.peerDependencies['react-dom']).toBe('>=18')
    expect(manifest.sideEffects).toContain('*.css')
  })
})
