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
 * - State and responsive variants (`hover:`, `focus-within:`, `disabled:`,
 *   `aria-[…]:`, `sm:` …) are then lifted out of `components.motet` into the
 *   top-level `motet-states` layer, which `index.css` declares after
 *   `utilities`, scope included. See `liftStateVariants` for why.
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
/** Where their variant-prefixed rules go; declared after `utilities` in `index.css`. */
const STATE_LAYER = 'motet-states'

/**
 * Moves every rule produced by a variant-prefixed utility out of
 * `components.motet` into `@layer motet-states`.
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
 * Host `className` overrides still win: Motet's `cn()` runs tailwind-merge, so
 * a host `hover:bg-…` removes Motet's own `hover:bg-…` from the element and
 * nothing of Motet's is left to compete with it.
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
      const variant = rule.selectors.filter(isVariantSelector)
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
 * Whether a selector's utility class carries a variant: its class name,
 * unescaped, has a `:` outside `[...]` and `(...)`. `hover:bg-x`,
 * `aria-[expanded=true]:x`, `[&>svg]:size-4` and `sm:grid-cols-2` do;
 * `text-[color:var(--x)]` and `[mask:none]` do not. `.motet`, `.group` and
 * `.peer` never contain a colon, so every class in the selector can be checked.
 */
function isVariantSelector(selector) {
  let variant = false
  selectorParser((selectors) => {
    selectors.walkClasses((node) => {
      if (hasTopLevelColon(node.value)) variant = true
    })
  }).processSync(selector)
  return variant
}

function hasTopLevelColon(name) {
  let depth = 0
  for (const char of name) {
    if (char === '[' || char === '(') depth++
    else if (char === ']' || char === ')') depth = Math.max(0, depth - 1)
    else if (char === ':' && depth === 0) return true
  }
  return false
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
