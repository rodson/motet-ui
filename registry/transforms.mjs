/*
 * Pure source transforms used by `build.mjs`. Each takes text from
 * `packages/motet-ui/src` and returns what a shadcn app receives; none of them
 * touch the file system.
 */
import { posix } from 'node:path'
import postcss from 'postcss'
import ts from 'typescript'

/**
 * Rewrites the library's relative imports to the aliases a shadcn app
 * resolves, and reports what the file depends on.
 *
 * - `lib/utils`           -> `@/lib/utils` (every shadcn app ships the same `cn`)
 * - `lib/<name>`          -> `@/lib/motet/<name>`
 * - `components/<g>/<n>`  -> `@/components/motet/<n>`
 *
 * Specifiers are located with TypeScript's pre-processor, so look-alike text in
 * strings and comments is never rewritten.
 *
 * @param {string} source file text
 * @param {{ file: string, srcDir: string }} options absolute path of the file, and of `src/`
 * @returns {{ code: string, internal: string[], packages: string[] }}
 *   `internal`: src-relative module paths (no extension) the file imports, in
 *   source order, `lib/utils` excluded; `packages`: bare package names, sorted.
 */
export function rewriteImports(source, { file, srcDir }) {
  const internal = []
  const packages = new Set()
  const edits = []

  for (const ref of ts.preProcessFile(source, true, true).importedFiles) {
    const specifier = ref.fileName
    // `pos` is the opening quote; the literal spans the specifier plus both quotes.
    const start = ref.pos
    const end = start + specifier.length + 2
    const quote = source[start]
    if ((quote !== "'" && quote !== '"') || source[end - 1] !== quote) {
      throw new Error(`${file}: cannot locate the import of '${specifier}'`)
    }

    if (specifier.startsWith('@/')) {
      throw new Error(`${file}: '${specifier}' uses a path alias; library source must import relatively`)
    }
    if (!specifier.startsWith('.')) {
      packages.add(packageName(specifier))
      continue
    }

    const target = posix.relative(
      toPosix(srcDir),
      posix.join(posix.dirname(toPosix(file)), specifier),
    )
    const rewritten = aliasFor(target, file)
    if (target !== 'lib/utils') internal.push(target)
    edits.push({ start, end, text: `${quote}${rewritten}${quote}` })
  }

  let code = source
  for (const edit of edits.reverse()) {
    code = code.slice(0, edit.start) + edit.text + code.slice(edit.end)
  }
  return { code, internal, packages: [...packages].sort() }
}

function aliasFor(target, file) {
  if (target.startsWith('..')) {
    throw new Error(`${file}: import of '${target}' reaches outside the library source`)
  }
  if (target === 'lib/utils') return '@/lib/utils'
  const lib = target.match(/^lib\/([\w.-]+)$/)
  if (lib) return `@/lib/motet/${lib[1]}`
  const component = target.match(/^components\/(?:foundation|ai|console)\/([\w.-]+)$/)
  if (component) return `@/components/motet/${component[1]}`
  throw new Error(`${file}: no registry location for '${target}'`)
}

/** `@scope/pkg/sub` -> `@scope/pkg`, `pkg/sub` -> `pkg`. */
function packageName(specifier) {
  const parts = specifier.split('/')
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
}

const toPosix = (path) => path.split('\\').join('/')

/**
 * Starts the module with `'use client'` unless it already has the directive.
 * The npm build stamps it on every module (tsup `banner`), so a component that
 * is a Client Component from `motet-ui` stays one when copied into a Next.js
 * app; files that carry the directive already are left untouched.
 */
export function ensureUseClient(source) {
  if (/^\s*(['"])use client\1/.test(source)) return source
  return `'use client'\n\n${source}`
}

/**
 * Reads `tokens.css` into shadcn `cssVars`: Obsidian (`.motet`) becomes
 * `dark`, Paper (`.motet[data-mt-theme='paper']`) becomes `light`, keys drop
 * the leading `--`. Paper inherits whatever it does not override, exactly as
 * the cascade does in the npm build.
 *
 * @param {string} css
 * @returns {{ light: Record<string, string>, dark: Record<string, string> }}
 */
export function cssVarsFromTokens(css) {
  const blocks = { obsidian: null, paper: null }
  postcss.parse(css).walkRules((rule) => {
    const theme = THEME_SELECTORS[normaliseSelector(rule.selector)]
    if (!theme) throw new Error(`tokens.css: unexpected rule '${rule.selector}'`)
    if (blocks[theme]) throw new Error(`tokens.css: '${rule.selector}' is declared twice`)
    const tokens = {}
    rule.walkDecls((decl) => {
      if (!decl.prop.startsWith('--')) return // `color-scheme` and friends
      if (!decl.prop.startsWith('--mt-')) {
        throw new Error(`tokens.css: '${decl.prop}' is not a --mt-* token`)
      }
      tokens[decl.prop.slice(2)] = collapse(decl.value)
    })
    blocks[theme] = tokens
  })

  const dark = blocks.obsidian ?? {}
  const paper = blocks.paper ?? {}
  for (const key of Object.keys(paper)) {
    if (!(key in dark)) throw new Error(`tokens.css: --${key} is declared for Paper only`)
  }
  return { light: { ...dark, ...paper }, dark: { ...dark } }
}

const THEME_SELECTORS = {
  '.motet': 'obsidian',
  ".motet[data-mt-theme='paper']": 'paper',
}

const normaliseSelector = (selector) => collapse(selector).replace(/"/g, "'")

/**
 * Picks the parts of `base.css` a shadcn app has no other source for: every
 * `@keyframes`, the standalone `motet-*` classes, the portal wrapper rule, and
 * the `@media` / `@container` blocks holding standalone `motet-*` classes.
 * Rules scoped to the `.motet` root (fonts, scrollbars, default colours) are
 * the npm package's theming mechanism and stay out: in a shadcn app the app's
 * own base layer owns them. A rule that fits neither group is an error, so a
 * new rule in base.css cannot be dropped silently.
 *
 * Everything lands in `@layer components`, mirroring the npm build's
 * `components.motet-base` sublayer. Keyframes go there too: the shadcn CLI
 * moves a top-level `@keyframes` key into `@theme inline`, where Tailwind v4
 * only emits keyframes that an `--animate-*` variable uses.
 *
 * @param {string} css
 * @returns {{ '@layer components': Record<string, Record<string, unknown>> }}
 */
export function cssFromBase(css) {
  const layer = {}
  const root = postcss.parse(css)
  root.each((node) => {
    if (node.type === 'atrule' && node.name === 'keyframes') {
      const name = node.params.trim()
      if (!name.startsWith('motet-')) {
        throw new Error(`base.css: @keyframes ${name} is outside the motet- namespace`)
      }
      const frames = {}
      node.each((frame) => {
        if (frame.type === 'rule') frames[collapse(frame.selector).replace(/\s*,\s*/g, ', ')] = declarations(frame)
      })
      layer[`@keyframes ${name}`] = frames
    } else if (node.type === 'rule') {
      const selectors = node.selectors.map(collapse)
      if (selectors.every((selector) => STANDALONE.test(selector) || selector === PORTAL)) {
        layer[selectors.join(', ')] = declarations(node)
      } else if (!selectors.every((selector) => ROOT_SCOPED.test(selector) && selector !== PORTAL)) {
        throw new Error(
          `base.css: '${selectors.join(', ')}' is neither a standalone .motet-* rule nor scoped to the .motet root`,
        )
      }
    } else if (node.type === 'atrule' && (node.name === 'media' || node.name === 'container')) {
      // Both at-rules hold only standalone .motet-* classes; the theme item
      // ships them as nested css keys (e.g. '@container (min-width: 28rem)').
      const query = `@${node.name} ${collapse(node.params)}`
      const rules = layer[query] ?? {}
      node.each((child) => {
        const selectors = child.type === 'rule' ? child.selectors.map(collapse) : []
        if (!selectors.length || !selectors.every((selector) => STANDALONE.test(selector))) {
          throw new Error(`base.css: ${query} may only hold standalone .motet-* rules`)
        }
        rules[selectors.join(', ')] = declarations(child)
      })
      layer[query] = rules
    } else if (node.type === 'atrule') {
      throw new Error(`base.css: unexpected @${node.name}; teach cssFromBase where it belongs`)
    }
  })
  return { '@layer components': layer }
}

/** `.motet-text-shimmer`, `.motet-x:hover`: classes components use directly. */
const STANDALONE = /^\.motet-[\w-]/
/** `.motet`, `.motet *`, `.motet code`: the npm root's own theming rules. */
const ROOT_SCOPED = /^\.motet(?![\w-])/
/** The portal wrapper (`lib/portal.tsx`) renders in every app, so it ships. */
const PORTAL = '.motet[data-motet-portal]'

function declarations(rule) {
  const out = {}
  rule.each((node) => {
    if (node.type !== 'decl') return
    if (node.prop in out) throw new Error(`base.css: '${node.prop}' repeats in '${rule.selector}'`)
    out[node.prop] = collapse(node.value) + (node.important ? ' !important' : '')
  })
  return out
}

const collapse = (text) => text.trim().replace(/\s+/g, ' ')
