import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ChangelogView } from '@/components/docs/changelog'
import { parseChangelog } from '@/lib/changelog'

const ROOT = join(import.meta.dirname, '../../..')
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8')
const version: string = JSON.parse(read('packages/motet-ui/package.json')).version
/** A release heading reads `unreleased` until publish day, then the ISO date it shipped. */
const STATUS = /^(?:unreleased|\d{4}-\d{2}-\d{2})$/

describe('changelog', () => {
  const { releases } = parseChangelog(read('CHANGELOG.md'))

  it('the newest release in CHANGELOG.md is the version in package.json', () => {
    expect(releases[0]?.version).toBe(version)
  })

  it('marks the newest release "unreleased" or with its publish date', () => {
    expect(releases[0].status).toMatch(STATUS)
  })

  it.each(['en', 'zh'])('the %s page states the package version and renders the file', (lang) => {
    const page = readFileSync(join(import.meta.dirname, `../content/${lang}/changelog.mdx`), 'utf8')
    expect(page).toContain(`**${version}**`)
    expect(page).toContain('<Changelog />')
    // No second copy of the entries: none of the file's bullets are repeated in the page.
    for (const item of releases.flatMap((r) => r.sections.flatMap((s) => s.items))) {
      expect(page).not.toContain(item)
    }
  })

  it('has a version, a status and at least one entry for every release', () => {
    expect(releases.length).toBeGreaterThan(0)
    for (const r of releases) {
      expect(r.version).toMatch(/^\d+\.\d+\.\d+/)
      expect(r.status.length).toBeGreaterThan(0)
      expect(r.sections.flatMap((s) => s.items).length).toBeGreaterThan(0)
    }
  })

  it('renders each release as a heading with its sections and inline code', () => {
    render(<ChangelogView releases={releases} />)
    const name = new RegExp(`^${version.replace(/\./g, '\\.')} — ${STATUS.source.slice(1, -1)}$`)
    expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toContain('Added')
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(3)
    expect([...document.querySelectorAll('li code')].map((code) => code.textContent)).toContain('ApiKeyInput')
  })

  describe('the reader', () => {
    const md = '# Changelog\nintro\n\n## 1.2.0 — 2027-01-05\nnote\n### Fixed\n- one `x`\n- [two](https://e.com)\n\n## 1.1.0 — unreleased\n### Added\n- three\n'
    const parsed = parseChangelog(md)
    it('splits releases, notes, sections and items', () => {
      expect(parsed.intro).toEqual(['intro'])
      expect(parsed.releases.map((r) => [r.version, r.status])).toEqual([['1.2.0', '2027-01-05'], ['1.1.0', 'unreleased']])
      expect(parsed.releases[0].notes).toEqual(['note'])
      expect(parsed.releases[0].sections[0]).toEqual({ title: 'Fixed', items: ['one `x`', '[two](https://e.com)'] })
    })
    it('renders links', () => {
      render(<ChangelogView releases={parsed.releases} />)
      expect(screen.getByRole('link', { name: 'two' })).toHaveAttribute('href', 'https://e.com')
    })
  })
})
