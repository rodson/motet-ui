import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/postcss'
import postcss, { type AtRule, type Container, type Rule } from 'postcss'
import { describe, expect, it } from 'vitest'
import motetScope from '../scripts/scope-styles.mjs'

const packageRoot = process.cwd()

async function compile(): Promise<{ css: string; root: postcss.Root }> {
  const result = await postcss([tailwindcss(), motetScope()]).process(`@import './index.css';`, {
    from: join(packageRoot, 'src/styles/index.css'),
  })
  return { css: result.css, root: postcss.parse(result.css) }
}

function layerOf(rule: Rule): string | null {
  let current = rule.parent as Container | undefined
  while (current) {
    if (current.type === 'atrule' && (current as AtRule).name === 'layer') {
      const atRule = current as AtRule
      return atRule.nodes ? atRule.params.trim() : null
    }
    current = current.parent as Container | undefined
  }
  return null
}

const { css, root } = await compile()

describe('stylesheet pipeline', () => {
  it('declares the layer order it relies on', () => {
    const order = root.nodes.find(
      (node): node is AtRule =>
        node.type === 'atrule' &&
        (node as AtRule).name === 'layer' &&
        !(node as AtRule).nodes &&
        (node as AtRule).params.startsWith('theme'),
    )
    expect(order?.params.replace(/\s+/g, '')).toBe('theme,base,components,utilities')
  })

  it('compiles utilities into the components.motet sublayer, never the host utilities layer', () => {
    const motetUtilities = new Set<string>()
    root.walkRules((rule) => {
      if (layerOf(rule) !== 'components.motet') return
      for (const selector of rule.selectors) motetUtilities.add(selector)
    })
    expect([...motetUtilities].some((selector) => selector.endsWith('.p-4'))).toBe(true)

    const hostUtilities: string[] = []
    root.walkAtRules('layer', (atRule) => {
      if (atRule.nodes && atRule.params.trim() === 'utilities') {
        atRule.walkRules((rule) => {
          hostUtilities.push(rule.selector)
        })
      }
    })
    expect(hostUtilities).toEqual([])
  })

  it('ships every rule inside a cascade layer and scoped to the motet root', () => {
    const unlayered: string[] = []
    const outsideRoot: string[] = []
    root.walkRules((rule) => {
      // Keyframe steps are not selectors and are already prefixed `motet-`.
      if (rule.parent?.type === 'atrule' && (rule.parent as AtRule).name === 'keyframes') return
      const layer = layerOf(rule)
      if (layer === null) unlayered.push(rule.selector)
      else if (rule.selector !== '.motet' && !rule.selector.includes('.motet')) {
        outsideRoot.push(rule.selector)
      }
    })
    expect(unlayered).toEqual([])
    // The only rule outside the Motet root is Tailwind's `@property` fallback,
    // which assigns `--tw-*` defaults and cannot affect a host's look.
    expect(outsideRoot).toEqual(['*, ::before, ::after, ::backdrop'])
  })

  it('re-roots preflight on .motet instead of html and body', () => {
    expect(css).not.toMatch(/(^|\})\s*(html|body)\s*\{/)
    expect(css).toMatch(/\.motet\s*\{[^}]*line-height/)
  })

  it('keeps test-only classes out of the shipped stylesheet', () => {
    // `pipeline-probe-class` appears only in a test file; the `@source` globs
    // reach `src/` and nothing else.
    expect(css).not.toContain('pipeline-probe-class')
    expect(readFileSync(join(packageRoot, 'tests/host-override.test.tsx'), 'utf8')).toContain(
      'pipeline-probe-class',
    )
  })

  it('does not apply a Tailwind class prefix', () => {
    // Prefixing would break class-name parity between the npm and registry outputs.
    expect(css).not.toMatch(/\.mt-[\w-]+\s*\{/)
  })
})
