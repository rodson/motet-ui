import selectorParser from 'postcss-selector-parser'

/**
 * Motet stylesheet scoper.
 *
 * Runs after Tailwind compiles `src/styles/index.css` and re-roots Motet's
 * layers on `.motet`, so nothing in the shipped stylesheet can leak into the
 * host page.
 *
 * - `components.motet-theme` — Tailwind's `:root, :host` block becomes
 *   `.motet`. Its variables (spacing, radii, text sizes) are only read by
 *   Motet utilities.
 * - `components.motet-preflight` — Tailwind's preflight re-rooted:
 *   document-root selectors (`html`, `:root`, `:host`) become `.motet`;
 *   everything else becomes a `.motet` descendant.
 * - `components.motet` — Motet's utilities, prefixed with `:where(.motet)`,
 *   which adds no specificity. The cascade-layer order, not the scope,
 *   decides who wins, so a host utility still beats Motet's base utilities.
 *
 * Everything else (`components.motet-tokens`, `components.motet-base`) is
 * already authored under `.motet`.
 *
 * - Tailwind's `@layer properties` fallback (`*, ::before, ::after, ::backdrop`
 *   initialising `--tw-*` variables for older Safari/Firefox) is emitted once
 *   any shadow/ring/translate utility is used. Left alone it would reset those
 *   variables on every element of the host page, so it is moved into
 *   `components.motet-preflight` and re-rooted on `.motet` like the rest.
 *
 * - Keyframe names are document-global, so every `@keyframes <name>` Tailwind
 *   emits (`spin`, `ping`, ...) is renamed `motet-<name>` and every
 *   `animation`, `animation-name` and `--animate-*` value referencing it is
 *   rewritten to match. Motet's own keyframes already carry the prefix.
 *
 * - State variants (`hover:`, `focus-within:`, `disabled:`, `aria-[…]:` …)
 *   are then lifted out of `components.motet` into the top-level
 *   `motet-states` layer, which `index.css` declares after `utilities`, scope
 *   included. Purely responsive or environment variants (`sm:`, `dark:`,
 *   `motion-reduce:` …) stay. See `liftStateVariants` for why.
 *
 * `@property` registrations are left alone: they are inert outside a matching
 * rule.
 */
export default function motetScope() {
  return {
    postcssPlugin: 'motet-scope',
    Once(root, { AtRule }) {
      relocateProperties(root)
      prefixKeyframes(root)
      root.walkRules((rule) => {
        const layer = layerName(rule.parent)
        if (!SCOPED_LAYERS.has(layer)) return
        rule.selector = scopeSelector(rule.selector)
      })
      liftStateVariants(root, AtRule)
    },
  }
}
motetScope.postcss = true

/** Motet's own utilities. */
const UTILITY_LAYER = 'components.motet'
/** Where their state-variant rules go; declared after `utilities` in `index.css`. */
const STATE_LAYER = 'motet-states'

/**
 * Moves every rule produced by a state-variant utility out of
 * `components.motet` into `@layer motet-states` (Rulings 83 and 92).
 *
 * Inside one Tailwind build a variant always beats its base utility: both have
 * the same layer, and the variant is emitted later (or with more specificity).
 * Motet's stylesheet is compiled separately from the host's, so that guarantee
 * has to survive the boundary. A host that compiles one of Motet's base
 * utilities (`.bg-transparent`, `.border-[var(--mt-border-default)]`) puts it
 * in `utilities`, which outranks every `components.*` sublayer; left in
 * `components.motet`, Motet's `hover:` / `focus-within:` partner of the same
 * property would never apply. In `motet-states`, after `utilities`, it does.
 *
 * Host `className` overrides with the same variant still win: Motet's `cn()`
 * runs tailwind-merge, so a host `hover:bg-…` removes Motet's own `hover:bg-…`
 * from the element. A host class with a different variant on the same
 * property (`aria-pressed:bg-…` against Motet's `hover:bg-…`) stays beside
 * Motet's and loses; the docs send that case to `!` or unlayered CSS.
 *
 * Rules whose variants are all media/environment conditions (`sm:`, `max-*:`,
 * `@md:`, `dark:`, `motion-reduce:`, `supports-*:` …) stay in
 * `components.motet`, below host utilities like Motet's base styles. A host
 * `lg:grid-cols-4` on an element carrying Motet's `sm:grid-cols-2` keeps both
 * classes (different variants), and must win at `lg` as it would in one build;
 * responsive pairs that could collide with a host base utility are kept out of
 * component class strings instead (`.motet-*` classes, Ruling 78).
 *
 * Each moved rule keeps its `:where(.motet)` scope and every wrapper it had
 * (`@media`, `@supports`, …). Rules are moved in document order and wrappers
 * are recreated once per source wrapper, so variant-vs-variant order inside
 * Motet is unchanged. Unprefixed utilities stay in `components.motet`.
 */
function liftStateVariants(root, AtRule) {
  const sources = []
  root.walkAtRules('layer', (atRule) => {
    if (atRule.nodes && atRule.params.trim() === UTILITY_LAYER) sources.push(atRule)
  })
  if (sources.length === 0) return

  const target = new AtRule({ name: 'layer', params: STATE_LAYER })
  const clones = new Map()

  for (const source of sources) {
    const found = []
    source.walkRules((rule) => {
      if (rule.parent?.type === 'atrule' && rule.parent.name === 'keyframes') return
      const variant = rule.selectors.filter(isStateSelector)
      if (variant.length > 0) found.push([rule, variant])
    })
    const moving = found.map(([rule, variant]) => {
      if (variant.length === rule.selectors.length) return rule
      // A merged rule with both kinds of selector: split it in place.
      const lifted = rule.clone({ selectors: variant })
      rule.selectors = rule.selectors.filter((selector) => !variant.includes(selector))
      rule.after(lifted)
      return lifted
    })

    for (const rule of moving) {
      const wrappers = []
      for (let node = rule.parent; node !== source; node = node.parent) wrappers.unshift(node)
      let into = target
      for (const wrapper of wrappers) {
        let clone = clones.get(wrapper)
        if (!clone) {
          clone = wrapper.clone({ nodes: [] })
          clones.set(wrapper, clone)
          into.append(clone)
        }
        into = clone
      }
      into.append(rule)
    }
  }

  // Wrappers emptied by the move; innermost first, so a parent left empty by
  // its child's removal goes too.
  for (const wrapper of [...clones.keys()].reverse()) {
    if (wrapper.nodes.length === 0) wrapper.remove()
  }
  if (target.nodes?.length) sources.at(-1).after(target)
}

/**
 * Whether a selector belongs in `motet-states`: one of its class tokens,
 * unescaped, has a variant chain with at least one variant that is not a pure
 * media/environment condition. `hover:bg-x`, `aria-[expanded=true]:x`,
 * `[&>svg]:size-4` and `sm:hover:x` do; `sm:grid-cols-2`, `dark:x` and
 * `text-[color:var(--x)]` do not. The decision comes from the class token, not
 * from the wrapping at-rule: `hover:` rules sit inside `@media (hover: hover)`
 * and still move. `.motet`, `.group` and `.peer` have no variants, so every
 * class in the selector can be checked.
 */
function isStateSelector(selector) {
  let state = false
  selectorParser((selectors) => {
    selectors.walkClasses((node) => {
      if (variantsOf(node.value).some((variant) => !isEnvironmentVariant(variant))) state = true
    })
  }).processSync(selector)
  return state
}

/**
 * Variants that only test the viewport, container, media or environment.
 * Everything else (states, structure, `aria-*`, `data-*`, `group-*`, `peer-*`,
 * `has-*`, `not-*`, `*`, `[&…]` …) counts as a state.
 */
const ENVIRONMENT_VARIANTS = [
  /^(?:sm|md|lg|xl|[2-9]xl)$/, // breakpoints
  /^(?:min|max)-./, // `max-sm`, `min-[600px]`, `max-[600px]`
  /^@/, // container queries: `@sm`, `@min-*`, `@max-*`, `@[…]`
  /^(?:motion-safe|motion-reduce|print|portrait|landscape|dark|forced-colors|inverted-colors|noscript)$/,
  /^contrast-/,
  /^(?:any-)?pointer-/,
  /^supports-/,
  /^\[@(?:media|supports|container)\b/, // arbitrary at-rule variants
]

const isEnvironmentVariant = (variant) => ENVIRONMENT_VARIANTS.some((pattern) => pattern.test(variant))

/**
 * Splits a class name into its variants, dropping the utility itself:
 * `sm:hover:bg-x` -> `['sm', 'hover']`. A `:` only separates variants outside
 * `[...]`, `(...)` and quoted strings, so `text-[color:var(--x)]` and
 * `content-[']:']` have none.
 */
function variantsOf(name) {
  const parts = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < name.length; i++) {
    const char = name[i]
    if (quote) {
      if (char === '\\') i++
      else if (char === quote) quote = null
    } else if (depth > 0 && (char === "'" || char === '"')) quote = char
    else if (char === '[' || char === '(') depth++
    else if (char === ']' || char === ')') depth = Math.max(0, depth - 1)
    else if (char === ':' && depth === 0) {
      parts.push(name.slice(start, i))
      start = i + 1
    }
  }
  return parts
}

/** Renames unprefixed `@keyframes` and the animation values that use them. */
function prefixKeyframes(root) {
  const renamed = new Set()
  root.walkAtRules('keyframes', (atRule) => {
    const name = atRule.params.trim()
    if (name.startsWith('motet-')) return
    renamed.add(name)
    atRule.params = `motet-${name}`
  })
  if (renamed.size === 0) return
  root.walkDecls((decl) => {
    if (decl.prop !== 'animation' && decl.prop !== 'animation-name' && !decl.prop.startsWith('--animate-')) return
    decl.value = decl.value.replace(/(^|[\s,])([\w-]+)(?=[\s,]|$)/g, (match, lead, word) =>
      renamed.has(word) ? `${lead}motet-${word}` : match,
    )
  })
}

/**
 * Moves Tailwind's `@layer properties` into Motet's own layer. Its universal
 * selector list gains `:root` so the `.motet` element itself is covered too
 * (`:root` is re-rooted to `.motet` by the scoping pass).
 */
function relocateProperties(root) {
  root.walkAtRules('layer', (atRule) => {
    if (atRule.params.trim() !== 'properties') return
    if (!atRule.nodes) {
      atRule.remove()
      return
    }
    atRule.params = 'components.motet-preflight'
    atRule.walkRules((rule) => {
      rule.selector = `:root, ${rule.selector}`
    })
  })
}

/** Layers whose selectors Tailwind authored for the document root. */
const SCOPED_LAYERS = new Set(['components.motet-theme', 'components.motet-preflight', 'components.motet'])

function layerName(node) {
  let current = node
  while (current) {
    if (current.type === 'atrule' && current.name === 'layer') {
      // A layer block's params name one layer; the order statement lists many
      // names and has no body, so it does not enclose any rule.
      return current.nodes ? `${current.params}`.trim() : null
    }
    current = current.parent
  }
  return null
}

const DOCUMENT_ROOT = new Set(['html', ':root', ':host'])

function isDocumentRoot(selector) {
  if (selector.nodes.length !== 1) return false
  const [node] = selector.nodes
  return DOCUMENT_ROOT.has(node.value) && (node.type === 'tag' || node.type === 'pseudo')
}

function hasHost(selector) {
  return selector.nodes.some((node) => node.type === 'pseudo' && node.value === ':host')
}

function scopeSelector(selector) {
  return selectorParser((selectors) => {
    const seen = new Set()
    selectors.each((sel) => {
      if (isDocumentRoot(sel)) {
        sel.removeAll()
        sel.append(selectorParser.className({ value: 'motet' }))
      } else if (hasHost(sel)) {
        // `:host` in a compound selector has no meaning outside a shadow root.
        sel.remove()
        return
      } else {
        // `:where()` adds no specificity, so only the cascade layer decides.
        sel.prepend(selectorParser.combinator({ value: ' ' }))
        sel.prepend(
          selectorParser.pseudo({
            value: ':where',
            nodes: [selectorParser.className({ value: 'motet' })],
          }),
        )
      }

      const printed = sel.toString()
      if (seen.has(printed)) sel.remove()
      else seen.add(printed)
    })
    selectors.each((sel) => {
      for (const node of sel.nodes) {
        node.spaces.before = ''
        node.spaces.after = ''
      }
    })
  }).processSync(selector)
}
