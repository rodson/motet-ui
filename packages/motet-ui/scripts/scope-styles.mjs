import selectorParser from 'postcss-selector-parser'

/**
 * Motet stylesheet scoper.
 *
 * Runs after Tailwind compiles `src/styles/index.css` and re-roots three layers
 * on `.motet`, so nothing in the shipped stylesheet can leak into the host page.
 *
 * - `theme` — Tailwind's `:root, :host` block becomes `.motet`. Its variables
 *   (spacing, radii, text sizes) are only read by Motet utilities.
 * - `base.motet-preflight` — Tailwind's preflight re-rooted: document-root
 *   selectors (`html`, `:root`, `:host`) become `.motet`; everything else
 *   becomes a `.motet` descendant. The root's own reset is authored in
 *   `src/styles/base.css`.
 * - `components.motet` — Motet's utilities, prefixed with `:where(.motet)`,
 *   which adds no specificity. The cascade-layer order, not the scope,
 *   decides who wins, so a host utility still beats Motet's.
 *
 * `@property` registrations and `@keyframes` are left alone: they are inert
 * outside a matching rule and Motet's keyframes are prefixed `motet-`.
 */
export default function motetScope() {
  return {
    postcssPlugin: 'motet-scope',
    Once(root) {
      root.walkRules((rule) => {
        const layer = layerName(rule.parent)
        if (layer !== 'theme' && layer !== 'base.motet-preflight' && layer !== 'components.motet') return
        rule.selector = scopeSelector(rule.selector)
      })
    },
  }
}
motetScope.postcss = true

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
