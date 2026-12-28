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

  it('fades overlays with translate, never transform', () => {
    // `usePosition` places portalled overlays with an inline `transform`. A CSS
    // animation on `transform` outranks inline styles and, with `forwards`,
    // leaves the overlay at (0, 0) permanently. `translate` composes with it.
    const steps: Record<string, Record<string, string>> = {}
    shipped.root.walkAtRules('keyframes', (atRule) => {
      if (atRule.params.trim() !== 'motet-fade-slide-in') return
      atRule.walkRules((rule) => {
        const declarations: Record<string, string> = {}
        rule.walkDecls((decl) => {
          declarations[decl.prop] = decl.value
        })
        steps[rule.selector] = declarations
      })
    })
    expect(steps).toEqual({
      from: { opacity: '0', translate: '0 4px' },
      to: { opacity: '1', translate: '0 0' },
    })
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

  it('ships markdown base rules in the motet-base layer', () => {
    // `.motet-markdown` is what the built-in renderer's root carries; the base
    // layer is the only one `cssFromBase` copies into the registry theme, so
    // the rules have to be standalone `.motet-*` selectors there.
    const inBase = selectorsIn(shipped.root, 'components.motet-base')
    expect(inBase).toContain('.motet-markdown')
    expect(inBase).toContain('.motet-markdown p')
    expect(inBase).toContain('.motet-markdown pre')
    expect(inBase).toContain('.motet-markdown-code')
    expect(inBase).toContain('.motet-markdown-streaming .motet-markdown')
    // Only a final paragraph or heading turns inline while streaming; a bare
    // `> :last-child` would also flatten lists, tables and code cards.
    expect(inBase).toContain('.motet-markdown-streaming .motet-markdown > p:last-child')
    expect(inBase).toContain('.motet-markdown-streaming .motet-markdown > h6:last-child')
    expect(inBase).not.toContain('.motet-markdown-streaming .motet-markdown > :last-child')

    const declared = (selector: string, prop: string) => {
      let value: string | undefined
      shipped.root.walkRules((rule) => {
        if (layerOf(rule) !== 'components.motet-base') return
        if (!rule.selectors.includes(selector)) return
        rule.walkDecls(prop, (decl) => {
          value = decl.value
        })
      })
      return value
    }
    // Single newlines survive exactly like the old `whitespace-pre-line` text
    // renderer did; fenced code takes its whitespace back.
    expect(declared('.motet-markdown', 'white-space')).toBe('pre-line')
    expect(declared('.motet-markdown pre', 'white-space')).toBe('pre')
    // Spacing goes around the code card, not inside its scroll area.
    expect(declared('.motet-markdown pre', 'margin')).toBeUndefined()
    expect(declared('.motet-markdown-code', 'margin')).toBe('0.9em 0')
    expect(declared('.motet-markdown-streaming .motet-markdown > p:last-child', 'display')).toBe(
      'inline',
    )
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

/**
 * The variants of a class name: `sm:hover:x` -> `['sm', 'hover']`. A `:` only
 * separates variants outside `[...]`, `(...)` and quotes: `text-[color:x]` and
 * `content-[']:']` have none.
 */
function variantsOf(name: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let start = 0
  for (let i = 0; i < name.length; i++) {
    const char = name[i]
    if (quote) {
      if (char === '\\') i++
      else if (char === quote) quote = null
    } else if (depth > 0 && (char === "'" || char === '"')) quote = char
    else if (char === '[' || char === '(') depth++
    else if (char === ']' || char === ')') depth--
    else if (char === ':' && depth === 0) {
      parts.push(name.slice(start, i))
      start = i + 1
    }
  }
  return parts
}

/**
 * Media and environment variants and their `not-` negations (Ruling 92); every
 * other variant is a state. (Custom breakpoints are recognised by the plugin
 * from their wrappers; the shipped CSS has none, and the classifier test below
 * covers them.)
 */
const ENVIRONMENT =
  /^(?:sm|md|lg|xl|2xl|(?:min|max)-.+|@.*|dark|motion-safe|motion-reduce|print|portrait|landscape|forced-colors|noscript|contrast-.+|(?:any-)?pointer-.+|supports-.+)$/
const isEnvironment = (variant: string): boolean =>
  variant.startsWith('not-') ? isEnvironment(variant.slice(4)) : ENVIRONMENT.test(variant)

/** A class that belongs in `motet-states`: some variant in its chain is a state. */
const isStateClass = (name: string) => variantsOf(name).some((variant) => !isEnvironment(variant))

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

/** Rules of one layer in document order, keyed by wrappers, classes and declarations. */
function ruleKeys(root: postcss.Root, layer: string, keep: (classes: string[]) => boolean = () => true): string[] {
  const keys: string[] = []
  root.walkRules((rule) => {
    if (layerOf(rule) !== layer) return
    if (rule.parent?.type === 'atrule' && (rule.parent as AtRule).name === 'keyframes') return
    const classes = classTokens(rule.selector).filter((name) => name !== 'motet')
    if (!keep(classes)) return
    const declarations: string[] = []
    rule.walkDecls((decl) => {
      declarations.push(`${decl.prop}:${decl.value}`)
    })
    keys.push(`${wrappersOf(rule).join(' / ')} | ${classes.join(' ')} | ${declarations.join(';')}`)
  })
  return keys
}

describe('state variants rank above host utilities (Rulings 83 and 92)', () => {
  // A host that compiles one of Motet's base utilities (`.bg-transparent`) puts
  // it in `utilities`, above every `components.*` sublayer. Motet's state
  // variant of the same property has to sit higher still. Purely responsive or
  // environment variants stay below host utilities with the base styles, so a
  // host `lg:grid-cols-4` still beats Motet's `sm:grid-cols-2`.
  let shipped: Awaited<typeof shippedPromise>

  beforeAll(async () => {
    shipped = await shippedPromise
  })

  it('leaves no state-variant rule in components.motet', () => {
    const left: string[] = []
    shipped.root.walkRules((rule) => {
      if (layerOf(rule) !== 'components.motet') return
      if (classTokens(rule.selector).some(isStateClass)) left.push(rule.selector)
    })
    expect(left).toEqual([])
  })

  it('splits Tailwind\'s utilities between the two layers, keeping order and wrappers', async () => {
    // The same entry compiled by Tailwind alone: every utility still sits in
    // `components.motet`, in Tailwind's order.
    const unscoped = postcss.parse(
      (await postcss([tailwindcss()]).process(`@import './index.css';`, { from: entry })).css,
    )
    const states = ruleKeys(unscoped, 'components.motet', (classes) => classes.some(isStateClass))
    const rest = ruleKeys(unscoped, 'components.motet', (classes) => !classes.some(isStateClass))

    expect(states.length).toBeGreaterThanOrEqual(31)
    expect(ruleKeys(shipped.root, 'motet-states')).toEqual(states)
    expect(ruleKeys(shipped.root, 'components.motet')).toEqual(rest)
  })

  it('keeps the :where(.motet) scope on moved rules', () => {
    const selectors = selectorsIn(shipped.root, 'motet-states')
    expect(selectors.length).toBeGreaterThanOrEqual(31)
    for (const selector of selectors) expect(selector).toMatch(/^:where\(\.motet\) /)
  })

  it('puts the known state partners in motet-states with their wrappers', () => {
    // Input / PromptComposer / DataTable search: focus border.
    expect(placementsOf(shipped.root, 'focus-within:border-[var(--mt-text-primary)]')).toEqual([
      { layer: 'motet-states', wrappers: [] },
    ])
    // Ghost Button: hover text, inside Tailwind's hover media query. The
    // wrapper is a media query, but the variant is a state, so it moves.
    expect(placementsOf(shipped.root, 'hover:text-[var(--mt-text-primary)]')).toEqual([
      { layer: 'motet-states', wrappers: ['media (hover: hover)'] },
    ])
    // A state background: hover only, inside the hover media query.
    expect(placementsOf(shipped.root, 'hover:bg-[var(--mt-bg-hover)]')).toEqual([
      { layer: 'motet-states', wrappers: ['media (hover: hover)'] },
    ])
    // Button's disabled state.
    expect(placementsOf(shipped.root, 'disabled:opacity-45')).toEqual([{ layer: 'motet-states', wrappers: [] }])
  })

  it('keeps the purely responsive sm:grid-cols-2 in components.motet, in its media block', () => {
    // PromptStarterGrid. A host `lg:grid-cols-4`
    // in `className` keeps both classes and must win at `lg`.
    expect(placementsOf(shipped.root, 'sm:grid-cols-2')).toEqual([
      { layer: 'components.motet', wrappers: ['media (width >= 40rem)'] },
    ])
  })

  it('leaves their base partners in components.motet', () => {
    for (const base of ['bg-transparent', 'border-[var(--mt-border-default)]', 'text-[var(--mt-text-secondary)]']) {
      expect(placementsOf(shipped.root, base), base).toEqual([{ layer: 'components.motet', wrappers: [] }])
    }
  })

  it('splits a merged rule and drops the wrappers it empties', async () => {
    const { css } = await postcss([motetScope()]).process(
      `@layer components.motet { .a, .hover\\:a:hover { color: red } @media (x) { .sm\\:hover\\:b:hover { color: blue } .c { color: green } } @media (y) { .md\\:focus\\:d:focus { color: red } } }`,
      { from: undefined },
    )
    expect(css).toBe(
      '@layer components.motet { :where(.motet) .a { color: red } @media (x) { :where(.motet) .c { color: green } } } ' +
        '@layer motet-states { :where(.motet) .hover\\:a:hover { color: red } @media (x) { :where(.motet) .sm\\:hover\\:b:hover { color: blue } } @media (y) { :where(.motet) .md\\:focus\\:d:focus { color: red } } }',
    )
  })

  it('moves a rule only when a variant in its chain is not a media or environment condition', async () => {
    // Compiled by Tailwind with two custom breakpoints, so every rule carries
    // the selector and wrappers Tailwind really emits.
    const cases: Record<string, string> = {
      'sm:hidden': 'components.motet',
      'max-[600px]:hidden': 'components.motet',
      '@md:hidden': 'components.motet',
      'dark:hidden': 'components.motet',
      'motion-safe:hidden': 'components.motet',
      'supports-[display:grid]:hidden': 'components.motet',
      // Negated environment variants compile to `@media not …` / `@supports not …`.
      'not-sm:hidden': 'components.motet',
      'not-dark:hidden': 'components.motet',
      'not-supports-[display:grid]:hidden': 'components.motet',
      // Known by name even when the selector is not the bare class.
      'sm:space-y-2': 'components.motet',
      'not-sm:space-y-2': 'components.motet',
      // Custom breakpoints: recognised from their wrappers.
      'xs:hidden': 'components.motet',
      'tablet:hidden': 'components.motet',
      'not-xs:hidden': 'components.motet',
      'md:hover:hidden': 'motet-states',
      'sm:hover:hidden': 'motet-states',
      'xs:hover:hidden': 'motet-states',
      // Two rules: `:not(:hover)`, and the bare class in `@media not (hover: hover)`.
      'not-hover:hidden': 'motet-states,motet-states',
      'aria-pressed:hidden': 'motet-states',
      '[&>svg]:hidden': 'motet-states',
      'group-hover/item:hidden': 'motet-states',
      'starting:opacity-0': 'motet-states',
      // The documented limit: a custom breakpoint on a utility whose selector is
      // not the bare class is not recognised.
      'xs:space-y-2': 'motet-states',
      // N3: a quoted `]` and `:` inside an arbitrary value are not a variant.
      "content-[']:']": 'components.motet',
      "hover:content-[']:']": 'motet-states',
    }
    const { root } = await compile(
      `@import './index.css';\n@theme { --breakpoint-xs: 30rem; --breakpoint-tablet: 48rem; }\n@source inline("${Object.keys(cases).join(' ')}");`,
    )
    const placed = Object.fromEntries(
      Object.keys(cases).map((name) => [name, placementsOf(root, name).map((placement) => placement.layer).join()]),
    )
    expect(placed).toEqual(cases)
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
    // A breakpoint alone is not a state.
    expect(layerOfClass('max-[600px]:hidden')).toEqual(['components.motet'])
  })
})

describe('reduced motion', () => {
  it('stops every built-in motet animation under prefers-reduced-motion', async () => {
    const { root } = await shippedPromise
    const guarded: string[] = []
    let blocks = 0
    root.walkAtRules('media', (atRule) => {
      if (atRule.params.replace(/\s+/g, ' ') !== '(prefers-reduced-motion: reduce)') return
      blocks++
      atRule.walkRules((rule) => {
        if (layerOf(rule) !== 'components.motet-base') return
        guarded.push(...rule.selectors)
        rule.walkDecls('animation', (decl) => expect(decl.value).toBe('none'))
      })
    })
    expect(blocks, 'no reduced-motion block in the base layer').toBeGreaterThan(0)
    expect(guarded).toEqual(
      expect.arrayContaining([
        '.motet-text-shimmer',
        '.motet-streaming-cursor',
        '.motet-animate-voice-bar',
        '.motet-animate-fade-in',
      ]),
    )
  })
})

describe('reduced motion for utility animations', () => {
  it('compiles motion-reduce:animate-none into the motet components layer', async () => {
    const { root } = await shippedPromise
    let hits = 0
    root.walkAtRules('media', (atRule) => {
      if (atRule.params.replace(/\s+/g, ' ') !== '(prefers-reduced-motion: reduce)') return
      atRule.walkRules((rule) => {
        if (layerOf(rule) !== 'components.motet') return
        if (!rule.selector.includes('motion-reduce\\:animate-none')) return
        hits++
        rule.walkDecls('animation', (decl) => expect(decl.value).toBe('none'))
      })
    })
    expect(hits, 'no motion-reduce:animate-none rule in components.motet').toBeGreaterThan(0)
  })
})
