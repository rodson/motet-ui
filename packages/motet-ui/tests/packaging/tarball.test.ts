import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Every file the manifest points at must be in the tarball `npm publish` would
 * upload. Runs against the built package (`pnpm test:packaging` builds first).
 */
const packageRoot = join(import.meta.dirname, '../..')
const manifest = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as Record<string, unknown>

function packedFiles(): Set<string> {
  const output = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: packageRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const [pack] = JSON.parse(output) as Array<{ files: Array<{ path: string }> }>
  return new Set(pack.files.map((file) => file.path))
}

/** Every string leaf under a manifest field (`exports` targets, `typesVersions` arrays). */
function targets(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(targets)
  if (value && typeof value === 'object') return Object.values(value).flatMap(targets)
  return []
}

describe('packed tarball', () => {
  const files = packedFiles()
  const declared = [
    ...targets(manifest.exports),
    ...targets(manifest.typesVersions),
    ...targets([manifest.main, manifest.module, manifest.types]),
  ].map((path) => path.replace(/^\.\//, ''))

  it('declares the .d.cts files and ships them', () => {
    for (const name of ['index', 'ai', 'ai-sdk', 'console', 'foundation']) {
      expect(declared).toContain(`dist/${name}.d.cts`)
    }
  })

  it.each([...new Set(declared)])('contains %s', (path) => {
    expect(files.has(path)).toBe(true)
  })
})
