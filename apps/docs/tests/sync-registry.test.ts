// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * `scripts/sync-registry.mjs` copies the generated shadcn registry into
 * `public/r/` before `next build` / `next dev` (Ruling 54). A missing registry
 * must stop the build: a silent skip ships a site whose install commands 404.
 */
const SCRIPT = join(import.meta.dirname, '../scripts/sync-registry.mjs')

function sync(from: string, to: string) {
  const result = spawnSync(process.execPath, [SCRIPT, from, to], { encoding: 'utf8' })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr }
}

let tmp: string
beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'motet-sync-registry-'))
})
afterEach(() => {
  rmSync(tmp, { recursive: true, force: true })
})

describe('sync-registry', () => {
  it('fails loudly when the registry has not been built', () => {
    const from = join(tmp, 'registry/public/r')
    const to = join(tmp, 'public/r')

    const { status, stderr } = sync(from, to)

    expect(status).not.toBe(0)
    expect(stderr).toContain(from)
    expect(stderr).toContain('pnpm registry:build')
    expect(existsSync(to)).toBe(false)
  })

  it('fails loudly when the registry output has no index', () => {
    const from = join(tmp, 'registry/public/r')
    mkdirSync(from, { recursive: true })
    writeFileSync(join(from, 'button.json'), '{"name":"button"}')

    const { status, stderr } = sync(from, join(tmp, 'public/r'))

    expect(status).not.toBe(0)
    expect(stderr).toContain('registry.json')
    expect(stderr).toContain('pnpm registry:build')
  })

  it('copies every item into the target and drops stale ones', () => {
    const from = join(tmp, 'registry/public/r')
    const to = join(tmp, 'public/r')
    mkdirSync(from, { recursive: true })
    mkdirSync(to, { recursive: true })
    writeFileSync(join(from, 'registry.json'), '{"name":"motet-ui","items":[]}')
    writeFileSync(join(from, 'chat-message.json'), '{"name":"chat-message"}')
    writeFileSync(join(to, 'removed-item.json'), '{"name":"removed-item"}')

    const { status, stdout } = sync(from, to)

    expect(status).toBe(0)
    expect(readdirSync(to).sort()).toEqual(['chat-message.json', 'registry.json'])
    expect(JSON.parse(readFileSync(join(to, 'chat-message.json'), 'utf8')).name).toBe('chat-message')
    expect(stdout).toContain('2 file(s)')
  })
})
