import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// A host's `utilities` layer beats Motet's `components.motet` layer, so a Motet
// element carrying a base utility AND a responsive variant of the same property
// loses the variant whenever the host emits that base utility. Such switches
// belong in namespaced `.motet-*` classes in `src/styles/base.css` (Ruling 78).
// Only state variants move above `utilities` into `motet-states`; responsive
// ones stay in `components.motet` (Ruling 92), so this guard still matters.

const root = join(process.cwd(), 'src/components')
const VARIANT = /^(?:sm|md|lg|xl|2xl):(.+)$/

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.tsx') ? [path] : []
  })
}

/** Splits on whitespace outside `[...]` so arbitrary values stay one token. */
function tokens(text: string): string[] {
  return text.match(/(?:[^\s\[]|\[[^\]]*\])+/g) ?? []
}

/** Utility "family": the part before the value, e.g. `flex-col` -> `flex-direction`. */
const GROUPS: Array<[string, RegExp]> = [
  ['flex-direction', /^flex-(?:row|col)(?:-reverse)?$/],
  ['display', /^(?:hidden|block|inline|inline-block|inline-flex|flex|grid|inline-grid|contents|table)$/],
  ['align-items', /^items-/],
  ['justify-content', /^justify-/],
  ['width', /^w-/],
  ['height', /^h-/],
  ['padding-left', /^pl-/],
  ['padding-right', /^pr-/],
  ['padding-x', /^px-/],
  ['padding-y', /^py-/],
  ['padding', /^p-/],
  ['margin-left', /^ml-/],
  ['margin-right', /^mr-/],
  ['gap', /^gap-/],
  ['grid-template-columns', /^grid-cols-/],
  ['font-size', /^text-(?:xs|sm|base|lg|xl|[2-9]xl)$/],
]

const propertyOf = (utility: string): string | null =>
  GROUPS.find(([, pattern]) => pattern.test(utility))?.[0] ?? null

function collisions(text: string): string[] {
  const all = tokens(text)
  const base = new Map<string, string>()
  for (const token of all) {
    if (token.includes(':')) continue
    const property = propertyOf(token)
    if (property) base.set(property, token)
  }
  const found: string[] = []
  for (const token of all) {
    const match = VARIANT.exec(token)
    if (!match) continue
    const property = propertyOf(match[1])
    if (property && base.has(property)) found.push(`${base.get(property)} vs ${token}`)
  }
  return found
}

describe('responsive variants never share an element with their base utility', () => {
  it('finds no base + responsive pair for one property in src/components', () => {
    const offenders: string[] = []
    for (const file of files(root)) {
      const lines = readFileSync(file, 'utf8').split('\n')
      lines.forEach((line, index) => {
        // Every quoted/backticked string on the line is a candidate class string.
        for (const literal of line.match(/(['"`])(?:(?!\1).)*\1/g) ?? []) {
          for (const pair of collisions(literal.slice(1, -1))) {
            offenders.push(`${file.slice(root.length - 'src/components'.length)}:${index + 1}  ${pair}`)
          }
        }
      })
    }
    expect(offenders).toEqual([])
  })

  it('detects the known collision shapes', () => {
    expect(collisions('flex flex-col lg:flex-row')).toEqual(['flex-col vs lg:flex-row'])
    expect(collisions('hidden sm:inline-flex')).toEqual(['hidden vs sm:inline-flex'])
    expect(collisions('w-full sm:w-[240px]')).toEqual(['w-full vs sm:w-[240px]'])
    expect(collisions('grid gap-3 sm:grid-cols-2')).toEqual([])
    expect(collisions('flex sm:items-center')).toEqual([])
  })
})
