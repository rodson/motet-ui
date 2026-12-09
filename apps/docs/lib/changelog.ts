/**
 * A reader for `CHANGELOG.md`, which has one fixed shape:
 *
 *   # Changelog
 *   intro paragraph(s)
 *   ## <version> — <status or date>
 *   ### <section>
 *   - item
 *
 * Items are single lines; `` `code` `` and `[text](url)` are the only inline
 * markup. The docs Changelog page renders this file and keeps no copy of the
 * entries, so the file is the one place a release is written.
 */

export interface Release {
  /** `0.1.0`, as written before the dash. */
  version: string
  /** What follows the dash: a date, or `unreleased`. */
  status: string
  /** Text between the release heading and its first section. */
  notes: string[]
  sections: { title: string; items: string[] }[]
}

export function parseChangelog(markdown: string): { intro: string[]; releases: Release[] } {
  const intro: string[] = []
  const releases: Release[] = []
  let release: Release | undefined
  let section: Release['sections'][number] | undefined

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || /^# /.test(line)) continue
    const heading = /^##\s+(\S+)\s+[—–-]\s+(.+)$/.exec(line)
    if (heading) {
      release = { version: heading[1], status: heading[2].trim(), notes: [], sections: [] }
      releases.push(release)
      section = undefined
    } else if (/^###\s+/.test(line) && release) {
      section = { title: line.replace(/^###\s+/, ''), items: [] }
      release.sections.push(section)
    } else if (/^[-*]\s+/.test(line) && section) {
      section.items.push(line.replace(/^[-*]\s+/, ''))
    } else if (release && !section) {
      release.notes.push(line)
    } else if (!release) {
      intro.push(line)
    }
  }
  return { intro, releases }
}
