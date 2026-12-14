import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const packageRoot = process.cwd()
const manifest = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
  main: string
  module: string
  types: string
  typesVersions: Record<string, Record<string, string[]>>
  exports: Record<string, unknown>
  peerDependencies: Record<string, string>
  peerDependenciesMeta?: Record<string, { optional?: boolean }>
  dependencies?: Record<string, string>
  optionalDependencies?: Record<string, string>
  sideEffects: string[]
}

const ENTRIES = {
  '.': 'index',
  './foundation': 'foundation',
  './ai': 'ai',
  './ai-sdk': 'ai-sdk',
  './console': 'console',
}

describe('package manifest', () => {
  it('gives each condition its own declarations: .d.ts for import, .d.cts for require', () => {
    // The package is `"type": "module"`, so a `.d.ts` is an ESM declaration. A
    // CommonJS consumer on `node16`/`nodenext` that resolved one would get TS1479.
    for (const [subpath, name] of Object.entries(ENTRIES)) {
      expect(manifest.exports[subpath], subpath).toEqual({
        import: { types: `./dist/${name}.d.ts`, default: `./dist/${name}.js` },
        require: { types: `./dist/${name}.d.cts`, default: `./dist/${name}.cjs` },
      })
      // `types` must come first inside each condition.
      for (const condition of ['import', 'require'] as const) {
        const target = (manifest.exports[subpath] as Record<string, Record<string, string>>)[condition]
        expect(Object.keys(target)).toEqual(['types', 'default'])
      }
    }
  })

  it('points resolvers that ignore `exports` at the root entry and the sub-path types', () => {
    expect(manifest.main).toBe('./dist/index.cjs')
    expect(manifest.module).toBe('./dist/index.js')
    expect(manifest.types).toBe('./dist/index.d.ts')
    // TypeScript's `node10` resolution reads `typesVersions` for `motet-ui/ai` and friends.
    expect(manifest.typesVersions).toEqual({
      '*': {
        ai: ['./dist/ai.d.ts'],
        'ai-sdk': ['./dist/ai-sdk.d.ts'],
        console: ['./dist/console.d.ts'],
        foundation: ['./dist/foundation.d.ts'],
      },
    })
  })

  it('exports the compiled stylesheet', () => {
    expect(manifest.exports['./styles.css']).toBe('./dist/styles.css')
  })

  it('keeps the AI SDK an optional peer of the adapter entry only', () => {
    expect(manifest.peerDependencies.ai).toBe('^7.1.5')
    expect(manifest.peerDependenciesMeta?.ai?.optional).toBe(true)
    expect(manifest.dependencies?.ai).toBeUndefined()
    expect(manifest.optionalDependencies?.ai).toBeUndefined()
  })

  it('declares React as a peer at >=18 and keeps CSS side-effectful', () => {
    expect(manifest.peerDependencies.react).toBe('>=18')
    expect(manifest.peerDependencies['react-dom']).toBe('>=18')
    expect(manifest.sideEffects).toContain('*.css')
  })
})
