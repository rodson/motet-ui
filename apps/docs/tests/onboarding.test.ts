// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Adoption is blocked by a missing feedback path as much as by missing code.
 * These tests pin the issue forms, the try-it scenarios and the links that
 * lead a first-time reader to them, in both README locales.
 */
const ROOT = join(import.meta.dirname, '../../..')
const read = (...segments: string[]) => {
  const file = join(ROOT, ...segments)
  expect(existsSync(file), `${segments.join('/')} is missing`).toBe(true)
  return readFileSync(file, 'utf8')
}
const TEMPLATES = '.github/ISSUE_TEMPLATE'
const FEEDBACK = 'https://github.com/rodson/motet-ui/issues/new?template=try_it_feedback.yml'
const SHOWCASE = 'https://github.com/rodson/motet-ui/issues/new?template=showcase.yml'
const STARTER = 'https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter'

describe('adoption onboarding', () => {
  it('offers feedback and showcase issue forms', () => {
    for (const file of ['try_it_feedback.yml', 'showcase.yml', 'config.yml']) {
      const text = read(TEMPLATES, file)
      expect(text, file).toMatch(/^name:|^blank_issues_enabled:|^contact_links:/m)
    }
    expect(read(TEMPLATES, 'try_it_feedback.yml')).toContain('What you tried')
    expect(read(TEMPLATES, 'showcase.yml')).toContain('Link')
  })

  it.each([
    ['README.md', '## Try it'],
    ['README.zh-CN.md', '## 试用与反馈'],
  ])('%s has a try-it section that leads to the forms', (file, heading) => {
    const text = read(file)
    expect(text).toContain(heading)
    expect(text).toContain(STARTER)
    expect(text).toContain(FEEDBACK)
    expect(text).toContain(SHOWCASE)
  })

  it('the starter README points readers at the feedback form', () => {
    expect(read('examples/starter/README.md')).toContain(FEEDBACK)
  })
})

describe('issue form YAML', () => {
  it('quotes scalar values that contain a colon', () => {
    for (const file of ['config.yml', 'bug_report.yml', 'feature_request.yml', 'try_it_feedback.yml', 'showcase.yml']) {
      for (const line of read(TEMPLATES, file).split('\n')) {
        const scalar = /^\s*[a-z_]+:\s*(.+)$/.exec(line)?.[1]
        if (!scalar || /^['"|>[{[]/.test(scalar)) continue
        expect(scalar, `${file}: ${line.trim()}`).not.toContain(': ')
      }
    }
  })
})
