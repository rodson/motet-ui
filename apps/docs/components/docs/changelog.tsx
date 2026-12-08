import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Fragment, type ReactNode } from 'react'
import { parseChangelog, type Release } from '@/lib/changelog'

/** `code` and [text](url), the only inline markup the changelog uses. */
export function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (link) {
      return (
        <a key={i} href={link[2]}>
          {link[1]}
        </a>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export function ChangelogView({ releases }: { releases: Release[] }) {
  return (
    <>
      {releases.map((release) => (
        <section key={release.version} id={`v${release.version}`}>
          <h2>
            {release.version} — {release.status}
          </h2>
          {release.notes.map((note) => (
            <p key={note}>{inline(note)}</p>
          ))}
          {release.sections.map((section) => (
            <Fragment key={section.title}>
              <h3>{section.title}</h3>
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{inline(item)}</li>
                ))}
              </ul>
            </Fragment>
          ))}
        </section>
      ))}
    </>
  )
}

/**
 * The repo's `CHANGELOG.md`, read at build time (the docs build runs from
 * `apps/docs`). One file, no second copy: the entries are English in both
 * locales, as code and release notes are.
 */
export async function Changelog() {
  const markdown = await readFile(join(process.cwd(), '..', '..', 'CHANGELOG.md'), 'utf8')
  return <ChangelogView releases={parseChangelog(markdown).releases} />
}
