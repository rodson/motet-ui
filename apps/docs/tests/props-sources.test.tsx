import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { PropDoc } from '@/components/docs/props-table'
import { COMPONENT_PAGES, UNWRITTEN, type ComponentPage } from '@/lib/page-manifest'
import { normalize, readGroupSources, sourceDefault, sourceProps } from './helpers/props-source'

/**
 * Props tables against the library source (Task 9 rulings, "Props tables").
 *
 * Data-driven: it discovers every `content/<lang>/components/props/<group>.ts`
 * module, so adding a group's module (9c, 9d) extends it with no edit here.
 * Each module exports `PROPS: Record<ComponentName, PropDoc[]>`. For each
 * component it checks, against `components/<group>/<file>.tsx`:
 *
 *  - every documented prop exists in the props interface (a documented prop the
 *    source lacks is a failure), with the same type text and the same required
 *    marker;
 *  - every public prop has a row, except the allow-list below;
 *  - a documented default is the one in the source's destructuring;
 *  - both locales document the same names, types, defaults and required flags,
 *    and only the descriptions differ.
 */

/**
 * Props that need no row. `children` and `className` are universal and
 * described on the page; `style` and the rest of the DOM attributes arrive
 * through the spread (`...props`) and are not part of the interface body.
 */
const NO_ROW_NEEDED = new Set(['children', 'className', 'style'])

const LIB = join(import.meta.dirname, '../../../packages/motet-ui/src/components')
const CONTENT = join(import.meta.dirname, '../content')
const LANGS = ['en', 'zh'] as const
type Lang = (typeof LANGS)[number]

type PropsModule = { PROPS: Record<string, PropDoc[]> }
const modules = import.meta.glob<PropsModule>('../content/*/components/props/*.ts', { eager: true })

function moduleFor(lang: Lang, group: string): PropsModule | undefined {
  return modules[`../content/${lang}/components/props/${group}.ts`]
}

const groupsWithModules = [
  ...new Set(
    Object.keys(modules).map((path) => /props\/([\w-]+)\.ts$/.exec(path)![1]),
  ),
].sort()

const propsNameOf = (name: string) => `${name}Props`
const written = (page: ComponentPage) => !(UNWRITTEN as readonly string[]).includes(page.name)

describe('props modules', () => {
  it('exist in both locales for the same groups', () => {
    expect(groupsWithModules.length).toBeGreaterThan(0)
    for (const lang of LANGS) {
      const files = readdirSync(join(CONTENT, lang, 'components/props')).sort()
      expect(files).toEqual(groupsWithModules.map((g) => `${g}.ts`))
    }
  })

  it('document every written page of the group, and nothing unwritten', () => {
    for (const group of groupsWithModules) {
      const expected = COMPONENT_PAGES.filter((p) => p.group === group && written(p)).map((p) => p.name)
      for (const lang of LANGS) {
        expect(Object.keys(moduleFor(lang, group)!.PROPS).sort(), `${lang}/${group}`).toEqual(
          [...expected].sort(),
        )
      }
    }
  })
})

describe.each(groupsWithModules)('%s props against the source', (group) => {
  const pages = COMPONENT_PAGES.filter((p) => p.group === group && written(p))

  describe.each(pages.map((p) => [p.name, p] as const))('%s', (name, page) => {
    const file = `${page.registry}.tsx`
    const dir = join(LIB, group)
    it('has a source file', () => expect(existsSync(join(dir, file))).toBe(true))

    const sources = readGroupSources(dir, file)
    const source = sources[0]
    const actual = sourceProps(propsNameOf(name), sources)

    describe.each(LANGS)('%s table', (lang) => {
      const rows = moduleFor(lang, group)!.PROPS[name] ?? []

      it('documents only props that exist in the source interface', () => {
        const names = new Set(actual.map((p) => p.name))
        const unknown = rows.filter((r) => !names.has(r.name)).map((r) => r.name)
        expect(unknown, `documented but absent from ${propsNameOf(name)}`).toEqual([])
      })

      it('has a row for every public prop', () => {
        const documented = new Set(rows.map((r) => r.name))
        const missing = actual.filter((p) => !documented.has(p.name) && !NO_ROW_NEEDED.has(p.name))
        expect(missing.map((p) => p.name), `public props with no row in ${lang}`).toEqual([])
      })

      it('lists each prop once', () => {
        expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length)
      })

      it('mirrors the source type and required marker', () => {
        for (const row of rows) {
          const prop = actual.find((p) => p.name === row.name)
          if (!prop) continue
          expect(normalize(row.type), `${name}.${row.name} type`).toBe(prop.type)
          expect(Boolean(row.required), `${name}.${row.name} required`).toBe(prop.required)
        }
      })

      it('documents the default the source applies', () => {
        for (const row of rows) {
          if (row.default === undefined) continue
          expect(sourceDefault(row.name, source), `${name}.${row.name} default`).toBe(row.default)
        }
      })
    })

    it('shares names, types and defaults across locales; only descriptions differ', () => {
      const shape = (rows: PropDoc[]) =>
        rows.map(({ name: n, type, default: d, required }) => ({ n, type, d, required: Boolean(required) }))
      const en = moduleFor('en', group)!.PROPS[name] ?? []
      const zh = moduleFor('zh', group)!.PROPS[name] ?? []
      expect(shape(zh)).toEqual(shape(en))
      en.forEach((row, i) => {
        expect(row.description.length, `${name}.${row.name} en description`).toBeGreaterThan(0)
        expect(zh[i].description, `${name}.${row.name} is translated`).not.toBe(row.description)
        expect(zh[i].description, `${name}.${row.name} zh has Chinese`).toMatch(/[一-鿿]/)
      })
    })
  })
})

describe('the source reader', () => {
  const src = `
export type Size = 'a' | 'b'
export interface BaseProps {
  /** doc */
  label?: string
  mono?: boolean
}
export interface ThingProps extends Omit<BaseProps, 'mono'> {
  size?: Size
  items: Item<T>[]
  onChange?: (value: T) => void
  fmt?: {
    nested: number
  }
}
function Thing({ size = 'a', extra = 3 }: ThingProps) {}
`
  it('reads own members, expands aliases, follows Omit and skips nested members', () => {
    const props = sourceProps('ThingProps', [src])
    expect(props.map((p) => p.name)).toEqual(['size', 'items', 'onChange', 'fmt', 'label'])
    expect(props.find((p) => p.name === 'size')?.type).toBe("'a' | 'b'")
    expect(props.find((p) => p.name === 'items')?.required).toBe(true)
  })

  it('skips braces in a generic constraint when it finds the interface body', () => {
    const generic = `
export interface TableProps<T extends { id: string }> extends Omit<Base, 'children'> {
  rows: T[]
  pick?: (row: T) => void
}`
    expect(sourceProps('TableProps', [generic]).map((p) => p.name)).toEqual(['rows', 'pick'])
  })

  it('reads destructuring defaults', () => {
    expect(sourceDefault('size', src)).toBe("'a'")
    expect(sourceDefault('extra', src)).toBe('3')
    expect(sourceDefault('nope', src)).toBeUndefined()
  })

  it('reads an interface-less props alias as DOM-only', () => {
    expect(sourceProps('KbdProps', ['export type KbdProps = HTMLAttributes<HTMLElement>'])).toEqual([])
  })

  it('is what the files in the library look like', () => {
    const button = readFileSync(join(LIB, 'foundation/button.tsx'), 'utf8')
    expect(sourceProps('ButtonProps', [button]).map((p) => p.name)).toContain('shortcut')
  })
})
