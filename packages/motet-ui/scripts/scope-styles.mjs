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
 *   decides who wins, so a host utility still beats Motet's.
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
 * `@property` registrations are left alone: they are inert outside a matching
 * rule.
 */
export default function motetScope() {
  return {
    postcssPlugin: 'motet-scope',
    Once(root) {
      relocateProperties(root)
      prefixKeyframes(root)
      root.walkRules((rule) => {
        const layer = layerName(rule.parent)
        if (!SCOPED_LAYERS.has(layer)) return
        rule.selector = scopeSelector(rule.selector)
      })
    },
  }
}
motetScope.postcss = true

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
