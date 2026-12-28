// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * Release and Pages gate on ci.yml through a reusable-workflow call. That
 * graph lives in YAML, not in the JS test suite, so check-workflows.mjs is
 * the assertion CI runs; these tests pin it with broken fixtures.
 */
const ROOT = join(import.meta.dirname, '../../..')
const SCRIPT = join(ROOT, 'scripts/check-workflows.mjs')
const WORKFLOWS = join(ROOT, '.github/workflows')

const run = (root = ROOT) => spawnSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' })
const fixture = (name: string) => join(tmp, '.github/workflows', name)
const without = (name: string, text: string) =>
  writeFileSync(fixture(name), readFileSync(fixture(name), 'utf8').replace(text, ''))

let tmp: string

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'motet-workflows-'))
  cpSync(WORKFLOWS, join(tmp, '.github/workflows'), { recursive: true })
})

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true })
})

describe('check-workflows.mjs', () => {
  it('passes the real workflow graph', () => {
    const result = run()
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout).toContain('workflow graph: ok')
  })

  it('fails when release no longer waits for the check job', () => {
    without('release.yml', '    needs: check\n')
    const result = run(tmp)
    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('release.yml: release must need check')
  })

  it('fails when ci.yml stops being a reusable workflow', () => {
    without('ci.yml', '  workflow_call:\n')
    const result = run(tmp)
    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('ci.yml has no workflow_call trigger')
  })

  it('fails when a needs target is not a job', () => {
    writeFileSync(fixture('pages.yml'), readFileSync(fixture('pages.yml'), 'utf8').replace('needs: build', 'needs: missing'))
    const result = run(tmp)
    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('needs missing is not a job')
  })
})
