// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * `scripts/sync-version.mjs` owns every fact derived from the package version.
 * These tests run it against a throwaway copy of just the files it touches, so
 * the next release (0.9.0) is exercised without bumping the real version.
 */
const ROOT = join(import.meta.dirname, '../../..')
const SCRIPT = join(ROOT, 'scripts/sync-version.mjs')
const NEXT = '0.9.0'
const OLD = '0.8.0'

const CHANGELOG_FIXTURE = `# Changelog

Intro paragraph.

## ${OLD} — 2026-12-27

Old release notes.

### Added

- An old item with \`ApiKeyInput\`.
`

const PACKAGE_CHANGELOG_FIXTURE = `# motet-ui

## ${NEXT}

### Minor Changes

- [#21](https://example.com/pull/21) [\`abc1234\`](https://example.com/c/abc) Thanks [@rodson](https://example.com/u)! - Add \`NewThing\` for agent turns.

### Patch Changes

- [\`def5678\`](https://example.com/c/def) Thanks [@rodson](https://example.com/u)! - Fix \`OldThing\` handling.

## ${OLD}

### Minor Changes

- [\`1111111\`](https://example.com/c/111) Thanks [@rodson](https://example.com/u)! - An old change.
`

let tmp: string

function put(file: string, text: string) {
  const path = join(tmp, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

function read(file: string) {
  return readFileSync(join(tmp, file), 'utf8')
}

function run(mode: '--check' | '--write') {
  return spawnSync(process.execPath, [SCRIPT, mode, '--root', tmp], { encoding: 'utf8' })
}

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'motet-sync-version-'))
  // Version bumped by changesets; the derived files still carry the old version.
  put('packages/motet-ui/package.json', `{"name":"motet-ui","version":"${NEXT}"}\n`)
  put('packages/motet-ui/CHANGELOG.md', PACKAGE_CHANGELOG_FIXTURE)
  put('apps/docs/content/en/changelog.mdx', `The current version is **${OLD}**.\n`)
  put('apps/docs/content/zh/changelog.mdx', `当前的版本是 **${OLD}**。\n`)
  put('examples/starter/package.json', `{"dependencies":{"motet-ui":"^${OLD}"}}\n`)
  put('SECURITY.md', `# Security policy\n\n| Version | Supported |\n| --- | --- |\n| 0.8.x | Yes |\n| 0.7.x | No |\n`)
  put('CHANGELOG.md', CHANGELOG_FIXTURE)
})

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true })
})

describe('sync-version --check', () => {
  it('fails with every stale derived file named', () => {
    const result = run('--check')
    expect(result.status).not.toBe(0)
    for (const file of [
      'apps/docs/content/en/changelog.mdx',
      'apps/docs/content/zh/changelog.mdx',
      'examples/starter/package.json',
      'SECURITY.md',
      'CHANGELOG.md',
    ]) {
      expect(result.stderr + result.stdout, `missing ${file}`).toContain(file)
    }
    // The failure names what to expect, not only which file to open.
    expect(result.stderr + result.stdout).toContain(`**${NEXT}**`)
    expect(result.stderr + result.stdout).toContain('| 0.9.x | Yes |')
  })

  it('only reads: no file changes on failure', () => {
    run('--check')
    expect(read('apps/docs/content/en/changelog.mdx')).toContain(`**${OLD}**`)
    expect(read('CHANGELOG.md')).toBe(CHANGELOG_FIXTURE)
  })
})

describe('sync-version --write', () => {
  it('updates every derived file and adds a parser-compatible changelog section', () => {
    const result = run('--write')
    expect(result.status, result.stderr).toBe(0)

    expect(read('apps/docs/content/en/changelog.mdx')).toContain(`**${NEXT}**`)
    expect(read('apps/docs/content/zh/changelog.mdx')).toContain(`**${NEXT}**`)
    expect(read('examples/starter/package.json')).toContain(`"motet-ui":"^${NEXT}"`)
    expect(read('SECURITY.md')).toContain('| 0.9.x | Yes |')
    expect(read('SECURITY.md')).toContain('| 0.8.x | No |')

    const changelog = read('CHANGELOG.md')
    expect(changelog).toContain(`## ${NEXT} — unreleased`)
    expect(changelog).toContain('### Added')
    expect(changelog).toContain('- Add `NewThing` for agent turns.')
    expect(changelog).toContain('### Fixed')
    expect(changelog).toContain('- Fix `OldThing` handling.')
    // Items are single lines; changelog-github's PR/commit prefix does not leak in.
    expect(changelog).not.toContain('Thanks [@rodson]')
    expect(changelog).not.toContain('[#21]')
    // Earlier releases and their prose are untouched.
    expect(changelog).toContain(`## ${OLD} — 2026-12-27`)
    expect(changelog).toContain('- An old item with `ApiKeyInput`.')
    expect(changelog).toContain('Old release notes.')
  })

  it('is idempotent and leaves human-polished notes and dates alone', () => {
    expect(run('--write').status).toBe(0)
    const polished = read('CHANGELOG.md')
      .replace(`## ${NEXT} — unreleased`, `## ${NEXT} — 2027-01-05`)
      .replace('- Add `NewThing` for agent turns.', '- `NewThing` now draws a whole agent turn.')
    put('CHANGELOG.md', polished)

    expect(run('--check').status).toBe(0)
    expect(run('--write').status).toBe(0)
    expect(read('CHANGELOG.md')).toBe(polished)
  })

  it('a patch bump keeps the previous minor, not its own, as the unsupported row', () => {
    put('packages/motet-ui/package.json', '{"name":"motet-ui","version":"0.8.1"}\n')
    put('packages/motet-ui/CHANGELOG.md', PACKAGE_CHANGELOG_FIXTURE.replace(`## ${NEXT}`, '## 0.8.1'))
    put('CHANGELOG.md', `# Changelog\n\n## 0.8.0 — 2026-12-27\n\n## 0.7.0 — 2026-12-24\n`)

    expect(run('--write').status).toBe(0)
    const security = read('SECURITY.md')
    expect(security).toContain('| 0.8.x | Yes |')
    expect(security).toContain('| 0.7.x | No |')
    expect(security).not.toContain('| 0.8.x | No |')
    expect(run('--check').status).toBe(0)
  })

  it('a major bump keeps the last released minor as the unsupported row', () => {
    put('packages/motet-ui/package.json', '{"name":"motet-ui","version":"1.0.0"}\n')
    put('packages/motet-ui/CHANGELOG.md', PACKAGE_CHANGELOG_FIXTURE.replace(`## ${NEXT}`, '## 1.0.0'))

    expect(run('--write').status).toBe(0)
    const security = read('SECURITY.md')
    expect(security).toContain('| 1.0.x | Yes |')
    expect(security).toContain('| 0.8.x | No |')
    expect(security).not.toContain('0.9.x')
    expect(run('--check').status).toBe(0)
  })

  it('passes --check afterwards', () => {
    expect(run('--write').status).toBe(0)
    const result = run('--check')
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout + result.stderr).toContain(`${NEXT} ok`)
  })
})
