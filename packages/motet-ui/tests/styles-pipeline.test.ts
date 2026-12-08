import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/postcss'
import postcss, { type AtRule, type Container, type Rule } from 'postcss'
import selectorParser from 'postcss-selector-parser'
import { beforeAll, describe, expect, it } from 'vitest'
import motetScope from '../scripts/scope-styles.mjs'

const packageRoot = process.cwd()
const entry = join(packageRoot, 'src/styles/index.css')

async function compile(source: string): Promise<{ css: string; root: postcss.Root }> {
  const result = await postcss([tailwindcss(), motetScope()]).process(source, { from: entry })
  return { css: result.css, root: postcss.parse(result.css) }
}

function layerOf(rule: Rule): string | null {
  // A rule can sit inside nested layer blocks; the innermost name wins.
  let current = rule.parent as Container | undefined
  let layer: string | null = null
  while (current) {
    if (current.type === 'atrule' && (current as AtRule).name === 'layer') {
      const atRule = current as AtRule
      if (atRule.nodes) layer = atRule.params.trim()
    }
    current = current.parent as Container | undefined
  }
  return layer
}

function selectorsIn(root: postcss.Root, layer: string): string[] {
  const found: string[] = []
  root.walkRules((rule) => {
    if (layerOf(rule) === layer) found.push(...rule.selectors)
  })
  return found
}

const shippedPromise = compile(`@import './index.css';`)

describe('shipped stylesheet', () => {
  let shipped: Awaited<typeof shippedPromise>

  beforeAll(async () => {
    shipped = await shippedPromise
  })

  it('declares the layer order it relies on', () => {
    // `motet-states` comes after `utilities` (Ruling 83). The statement is the
    // first layer rule in the file, so it fixes the order unless the host
    // declared one earlier.
    expect(shipped.css.match(/@layer\b[^;{]*[;{]/)?.[0]).toBe(
      '@layer theme, base, components, utilities, motet-states;',
    )
    // Tailwind also emits its own single-name order statement; the two Motet
    // declares are the ones that matter, and they come first.
    const atRules = shipped.root.nodes
      .filter(
        (node): node is AtRule =>
          node.type === 'atrule' && (node as AtRule).name === 'layer' && !(node as AtRule).nodes,
      )
      .map((atRule) => atRule.params.replace(/\s+/g, ''))
    expect(atRules.slice(0, 2)).toEqual([
      'theme,base,components,utilities,motet-states',
      'components.motet-preflight,components.motet-theme,components.motet-tokens,components.motet-base,components.motet',
    ])
  })

  it('never emits into theme, base or utilities — only into components and motet-states', () => {
    const elsewhere = new Set<string>()
    shipped.root.walkRules((rule) => {
      const layer = layerOf(rule)
      if (layer !== null && !layer.startsWith('components.motet') && layer !== 'motet-states') {
        elsewhere.add(layer)
      }
    })
    expect([...elsewhere]).toEqual([])
  })

  it('keeps every Motet default out of theme, base and utilities', () => {
    // A host's own preflight sits directly in `base`, and declarations in a
    // layer beat that layer's sublayers. Anything Motet put in `base` would
    // lose to a Tailwind host's reset (verified in Chrome; jsdom is not
    // layer-aware for border shorthands, so this is asserted structurally).
    const layers = new Set<string>()
    shipped.root.walkRules((rule) => {
      const layer = layerOf(rule)
      if (layer !== null) layers.add(layer)
    })
    expect(
      [...layers].every((layer) => layer.startsWith('components.motet') || layer === 'motet-states'),
    ).toBe(true)
    // The defaults the demo relies on live in `components.motet-base`.
    const defaults = selectorsIn(shipped.root, 'components.motet-base')
    expect(defaults).toContain('.motet')
    expect(defaults).toContain('.motet *')
  })

  it('declares the responsive layout classes in the base sublayer with their media blocks', () => {
    const inBase = (selector: string, query?: string) => {
      let hit = false
      shipped.root.walkRules((rule) => {
        if (layerOf(rule) !== 'components.motet-base' || !rule.selectors.includes(selector)) return
        const parent = rule.parent as AtRule
        const q = parent.type === 'atrule' && parent.name === 'media' ? parent.params.replace(/\s+/g, ' ') : undefined
        if (q === query) hit = true
      })
      return hit
    }
    for (const cls of ['stack-row', 'toolbar-row', 'search-field', 'reveal-inline-flex', 'reveal-inline', 'display-type', 'lead-indent']) {
      expect(inBase(`.motet-${cls}`), cls).toBe(true)
    }
    for (const cls of ['stack-row', 'search-field', 'reveal-inline-flex', 'reveal-inline', 'display-type', 'lead-indent']) {
      expect(inBase(`.motet-${cls}`, '(min-width: 40rem)'), `${cls} @40rem`).toBe(true)
    }
    expect(inBase('.motet-toolbar-row', '(min-width: 64rem)')).toBe(true)
    // `.motet-display-type` is the only reference to the display sizes now.
    expect(shipped.css).toMatch(/--text-3xl\s*:/)
    expect(shipped.css).toMatch(/--text-4xl\s*:/)
  })

  it('does not emit a stray `.container` utility from prop names in source', () => {
    // `MotetPortal` has a `container` prop; Tailwind sees the word as a candidate.
    // `@source not inline('container')` in index.css must keep it out.
    expect(selectorsIn(shipped.root, 'components.motet').join(' ')).not.toMatch(/\.container\b/)
    expect(shipped.css).not.toMatch(/\.container\b/)
  })

  it('does not emit a stray `.outline` utility from the variant name', () => {
    // `Badge`/`Button` have an `outline` variant; it is a real Tailwind utility,
    // so it is blocked in index.css. (`inline` is deliberately not blocked.)
    expect(shipped.css).not.toMatch(/\.outline\b(?!-)/)
  })

  it('emits no `.block` rule: no component uses it and `scrollIntoView({ block })` lives in a .ts file', () => {
    expect(shipped.css).not.toMatch(/\.block\b(?!-)/)
  })

  it('relocates Tailwind\'s `@layer properties` fallback into the motet root', () => {
    // Emitted once a shadow/ring/translate utility is used; unscoped it would
    // reset `--tw-*` on every element of the host page. It must survive the
    // move (old Safari/Firefox rely on it) with every selector under `.motet`.
    expect(shipped.css).not.toMatch(/@layer properties/)
    let fallback: Rule | null = null
    shipped.root.walkRules((rule) => {
      if (layerOf(rule) !== 'components.motet-preflight') return
      if (rule.parent?.type !== 'atrule' || (rule.parent as AtRule).name !== 'supports') return
      if (rule.selectors[0] === '.motet') fallback = rule
    })
    expect(fallback).not.toBeNull()
    const rule = fallback as unknown as Rule
    const declared: Record<string, string> = {}
    rule.walkDecls((decl) => {
      declared[decl.prop] = decl.value
    })
    expect(declared['--tw-translate-y']).toBe('0')
    expect(declared['--tw-shadow']).toBe('0 0 #0000')
    for (const selector of rule.selectors) {
      expect(selector).toMatch(/^(\.motet$|:where\(\.motet\) )/)
    }
  })

  it('prefixes every @keyframes with motet- and points animations at them', () => {
    const names: string[] = []
    shipped.root.walkAtRules('keyframes', (atRule) => {
      names.push(atRule.params.trim())
    })
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) expect(name).toMatch(/^motet-/)
    expect(names).toEqual(expect.arrayContaining(['motet-spin', 'motet-ping']))

    const animations: Record<string, string> = {}
    shipped.root.walkRules((rule) => {
      if (!/\.animate-(spin|ping)$/.test(rule.selector)) return
      rule.walkDecls('animation', (decl) => {
        animations[rule.selector] = decl.value
      })
    })
    expect(Object.keys(animations)).toHaveLength(2)
    let theme = ''
    shipped.root.walkDecls(/^--animate-(spin|ping)$/, (decl) => {
      theme += `${decl.prop}:${decl.value};`
    })
    expect(theme).toContain('--animate-spin:motet-spin 1s')
    expect(theme).toContain('--animate-ping:motet-ping 1s')
  })

  it('keeps the portal wrapper out of layout and paint', () => {
    // Checked on the compiled CSS so the assertion is about what ships; the
    // jsdom side is covered by `tests/styles-freshness.test.tsx`, which pins
    // the same rule through `getComputedStyle`.
    let declarations: Record<string, string> | null = null
    shipped.root.walkRules((rule) => {
      if (layerOf(rule) !== 'components.motet-base') return
      if (!rule.selectors.includes('.motet[data-motet-portal]')) return
      declarations = {}
      rule.walkDecls((decl) => {
        declarations![decl.prop] = decl.value
      })
    })
    expect(declarations).toEqual({ display: 'contents', 'background-color': 'transparent' })
  })

  it('ships every rule inside a cascade layer and scoped to the motet root', () => {
    const unlayered: string[] = []
    const outsideRoot: string[] = []
    shipped.root.walkRules((rule) => {
      // Keyframe steps (`0%`, `to`) are not selectors; their at-rule names are
      // asserted to be `motet-`-prefixed in the keyframes test above.
      if (rule.parent?.type === 'atrule' && (rule.parent as AtRule).name === 'keyframes') return
      const layer = layerOf(rule)
      if (layer === null) unlayered.push(rule.selector)
      else if (rule.selector !== '.motet' && !rule.selector.includes('.motet')) {
        outsideRoot.push(rule.selector)
      }
    })
    expect(unlayered).toEqual([])
    // Nothing at all sits outside the Motet root, including Tailwind's
    // `@property` fallback (absent until a utility needs its variables).
    expect(outsideRoot).toEqual([])
  })

  it('re-roots preflight on .motet instead of html and body', () => {
    expect(shipped.css).not.toMatch(/(^|\})\s*(html|body)\s*\{/)
    expect(shipped.css).toMatch(/\.motet\s*\{[^}]*line-height/)
  })

  it('does not apply a Tailwind class prefix', () => {
    // Prefixing would break class-name parity between the npm and registry outputs.
    // Tailwind v4's prefix is variant syntax (`mt:flex`), so it would show up as a
    // selector starting `.mt\:`. A plain `.mt-1` is just margin-top.
    expect(shipped.css).not.toMatch(/\.mt\\:/)
  })

  it('compiles margin-top utilities normally (`mt-1` is not a prefix)', async () => {
    const { root } = await compile(`@import './index.css';\n@source inline('mt-1');`)
    expect(selectorsIn(root, 'components.motet').some((sel) => sel.endsWith('.mt-1'))).toBe(true)
  })
})

describe('utility compilation', () => {
  it('puts utilities in the components.motet sublayer, never the host utilities layer', async () => {
    // The test entry adds candidates the way a component would: through an
    // explicit source, not through directory scanning.
    const { root } = await compile(
      `@import './index.css';\n@source inline('p-4 p-[13px]');`,
    )
    const utilities = selectorsIn(root, 'components.motet')

    expect(utilities.some((selector) => selector.endsWith('.p-4'))).toBe(true)
    expect(selectorsIn(root, 'utilities')).toEqual([])
  })

  it('does not exclude the `block` utility, so a component may use it', async () => {
    const { root } = await compile(`@import './index.css';\n@source inline('block');`)
    expect(selectorsIn(root, 'components.motet').some((sel) => sel.endsWith('.block'))).toBe(true)
  })

  it('scopes utilities with :where(.motet) and adds no specificity', async () => {
    const { root } = await compile(`@import './index.css';\n@source inline('p-4');`)
    const utility = selectorsIn(root, 'components.motet').find((selector) => selector.endsWith('.p-4'))

    // `:where()` contributes zero specificity, so only the layer decides.
    expect(utility).toBe(':where(.motet) .p-4')
  })

  it('scans only src/, never tests/ or a consumer tree', async () => {
    // A real Tailwind candidate, used only by a test; if the compiler scanned
    // `tests/` or the cwd it would emit this selector.
    const { css } = await compile(`@import './index.css';`)
    expect(css).not.toContain('p-\\[13px\\]')
    expect(readFileSync(join(packageRoot, 'tests/styles-pipeline.test.ts'), 'utf8')).toContain(
      'p-[13px]',
    )
  })

  it('builds identically from a different working directory', async () => {
    await new Promise<void>((resolve, reject) => {
      execFile(
        process.execPath,
        [join(packageRoot, 'scripts/build-styles.mjs')],
        { cwd: '/tmp' },
        (error) => (error ? reject(error) : resolve()),
      )
    })

    const { css } = await compile(`@import './index.css';`)
    expect(readFileSync(join(packageRoot, 'dist/styles.css'), 'utf8')).toBe(css)
  })
})

/** Unescaped class names in a selector (`hover:bg-x`, not `hover\:bg-x`). */
function classTokens(selector: string): string[] {
  const names: string[] = []
  selectorParser((selectors) => {
    selectors.walkClasses((node) => {
      names.push(node.value)
    })
  }).processSync(selector)
  return names
}

/** A variant prefix is a `:` outside `[...]` and `(...)`: `hover:x`, not `text-[color:x]`. */
function isVariantClass(name: string): boolean {
  let depth = 0
  for (const char of name) {
    if (char === '[' || char === '(') depth++
    else if (char === ']' || char === ')') depth--
    else if (char === ':' && depth === 0) return true
  }
  return false
}

/** The non-layer at-rules around a rule, outermost first: `['media (hover: hover)']`. */
function wrappersOf(rule: Rule): string[] {
  const wrappers: string[] = []
  for (let node = rule.parent as Container | undefined; node; node = node.parent as Container | undefined) {
    if (node.type !== 'atrule') continue
    const atRule = node as AtRule
    if (atRule.name !== 'layer') wrappers.unshift(`${atRule.name} ${atRule.params.replace(/\s+/g, ' ')}`)
  }
  return wrappers
}

/** Every rule whose selector carries the class, with its layer and wrappers. */
function placementsOf(root: postcss.Root, className: string) {
  const found: Array<{ layer: string | null; wrappers: string[] }> = []
  root.walkRules((rule) => {
    if (classTokens(rule.selector).includes(className)) {
      found.push({ layer: layerOf(rule), wrappers: wrappersOf(rule) })
    }
  })
  return found
}

/** Variant rules of one layer in document order, keyed by wrappers, classes and declarations. */
function variantRules(root: postcss.Root, layer: string): string[] {
  const keys: string[] = []
  root.walkRules((rule) => {
    if (layerOf(rule) !== layer) return
    const classes = classTokens(rule.selector).filter((name) => name !== 'motet')
    if (!classes.some(isVariantClass)) return
    const declarations: string[] = []
    rule.walkDecls((decl) => {
      declarations.push(`${decl.prop}:${decl.value}`)
    })
    keys.push(`${wrappersOf(rule).join(' / ')} | ${classes.join(' ')} | ${declarations.join(';')}`)
  })
  return keys
}

describe('state variants rank above host utilities (Ruling 83)', () => {
  // A host that compiles one of Motet's base utilities (`.bg-transparent`) puts
  // it in `utilities`, above every `components.*` sublayer. Motet's variant of
  // the same property has to sit higher still, as it would in one Tailwind build.
  let shipped: Awaited<typeof shippedPromise>

  beforeAll(async () => {
    shipped = await shippedPromise
  })

  it('leaves no variant-prefixed rule in components.motet', () => {
    const left: string[] = []
    shipped.root.walkRules((rule) => {
      if (layerOf(rule) !== 'components.motet') return
      if (classTokens(rule.selector).some(isVariantClass)) left.push(rule.selector)
    })
    expect(left).toEqual([])
  })

  it('moves every variant rule, in its original order and wrappers, and nothing else', async () => {
    // The same entry compiled by Tailwind alone: every utility still sits in
    // `components.motet`, in Tailwind's order.
    const unscoped = await postcss([tailwindcss()]).process(`@import './index.css';`, { from: entry })
    const expected = variantRules(postcss.parse(unscoped.css), 'components.motet')

    expect(expected.length).toBeGreaterThan(40)
    expect(variantRules(shipped.root, 'motet-states')).toEqual(expected)
    // Only variant rules moved.
    const plain: string[] = []
    shipped.root.walkRules((rule) => {
      if (layerOf(rule) !== 'motet-states') return
      if (!classTokens(rule.selector).some(isVariantClass)) plain.push(rule.selector)
    })
    expect(plain).toEqual([])
  })

  it('keeps the :where(.motet) scope on moved rules', () => {
    const selectors = selectorsIn(shipped.root, 'motet-states')
    expect(selectors.length).toBeGreaterThan(40)
    for (const selector of selectors) expect(selector).toMatch(/^:where\(\.motet\) /)
  })

  it('puts the known state partners in motet-states with their wrappers', () => {
    // Input / PromptComposer / DataTable search: focus border.
    expect(placementsOf(shipped.root, 'focus-within:border-[var(--mt-text-primary)]')).toEqual([
      { layer: 'motet-states', wrappers: [] },
    ])
    // Ghost Button: hover text, inside Tailwind's hover media query.
    expect(placementsOf(shipped.root, 'hover:text-[var(--mt-text-primary)]')).toEqual([
      { layer: 'motet-states', wrappers: ['media (hover: hover)'] },
    ])
    // An opacity modifier: the plain fallback and its color-mix `@supports` twin.
    expect(placementsOf(shipped.root, 'hover:bg-[var(--mt-bg-hover)]/60')).toEqual([
      { layer: 'motet-states', wrappers: ['media (hover: hover)'] },
      {
        layer: 'motet-states',
        wrappers: ['media (hover: hover)', 'supports (color: color-mix(in lab, red, red))'],
      },
    ])
    // Button's disabled state.
    expect(placementsOf(shipped.root, 'disabled:opacity-45')).toEqual([{ layer: 'motet-states', wrappers: [] }])
    // A responsive variant is a variant too.
    expect(placementsOf(shipped.root, 'sm:grid-cols-2')).toEqual([
      { layer: 'motet-states', wrappers: ['media (width >= 40rem)'] },
    ])
  })

  it('leaves their base partners in components.motet', () => {
    for (const base of ['bg-transparent', 'border-[var(--mt-border-default)]', 'text-[var(--mt-text-secondary)]']) {
      expect(placementsOf(shipped.root, base), base).toEqual([{ layer: 'components.motet', wrappers: [] }])
    }
  })

  it('splits a merged rule and drops the wrappers it empties', async () => {
    const { css } = await postcss([motetScope()]).process(
      `@layer components.motet { .a, .hover\\:a:hover { color: red } @media (x) { .sm\\:b { color: blue } .c { color: green } } @media (y) { .md\\:d { color: red } } }`,
      { from: undefined },
    )
    expect(css).toBe(
      '@layer components.motet { :where(.motet) .a { color: red } @media (x) { :where(.motet) .c { color: green } } } ' +
        '@layer motet-states { :where(.motet) .hover\\:a:hover { color: red } @media (x) { :where(.motet) .sm\\:b { color: blue } } @media (y) { :where(.motet) .md\\:d { color: red } } }',
    )
  })

  it('decides by the class token: a colon inside brackets is not a variant', async () => {
    const { root } = await compile(
      `@import './index.css';\n@source inline('text-[color:var(--mt-text-primary)] [mask-type:alpha] [&>svg]:shrink-0 aria-[expanded=true]:opacity-50 data-[state=open]:opacity-50 max-[600px]:hidden');`,
    )
    const layerOfClass = (name: string) => placementsOf(root, name).map((placement) => placement.layer)
    expect(layerOfClass('text-[color:var(--mt-text-primary)]')).toEqual(['components.motet'])
    expect(layerOfClass('[mask-type:alpha]')).toEqual(['components.motet'])
    expect(layerOfClass('[&>svg]:shrink-0')).toEqual(['motet-states'])
    expect(layerOfClass('aria-[expanded=true]:opacity-50')).toEqual(['motet-states'])
    expect(layerOfClass('data-[state=open]:opacity-50')).toEqual(['motet-states'])
    expect(layerOfClass('max-[600px]:hidden')).toEqual(['motet-states'])
  })
})
