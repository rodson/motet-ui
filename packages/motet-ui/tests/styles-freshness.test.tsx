import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

/**
 * Guard against testing against a stylesheet the test runner did not rebuild.
 *
 * Vitest caches transformed modules on disk (`node_modules/.vitest-cache`) and
 * keys a CSS module on the file that was *imported*, not on the files it
 * `@import`s. The compiled output of `tests/fixtures/test-styles.css` embeds
 * `src/styles/*.css`, but editing those leaves — a changed value, a new rule —
 * does not change the key, so the previous compilation is served and every
 * style assertion silently runs against CSS that is no longer on disk. Edits to
 * the fixture itself do invalidate, which makes the failure look selective.
 * `vitest.config.ts` therefore runs with `fsModuleCache: false`; this test is
 * the tripwire if that is ever turned back on.
 *
 * It does not compare against files (stale and fresh both parse). It asserts,
 * for each stylesheet in the chain, that a rule from it reached the parsed
 * stylesheet and that `getComputedStyle` evaluates it — plus the one rule whose
 * absence was the visible symptom.
 */

function layerRules(name: string): string[] {
  const sheet = document.styleSheets[0]
  for (const rule of Array.from(sheet.cssRules)) {
    if (rule instanceof CSSLayerBlockRule && rule.name === name) {
      return Array.from(rule.cssRules).map((inner) => inner.cssText)
    }
  }
  return []
}

describe('test stylesheet freshness', () => {
  it('parses every layer of the Motet stylesheet', () => {
    // `index.css` declares the sublayer order; each leaf supplies the rules.
    for (const layer of [
      'components.motet-theme',
      'components.motet-preflight',
      'components.motet-tokens',
      'components.motet-base',
      'components.motet',
    ]) {
      expect(layerRules(layer).length, `${layer} missing or empty`).toBeGreaterThan(0)
    }
  })

  it('applies tokens.css', () => {
    render(<div className="motet" data-testid="root" />)

    const style = getComputedStyle(screen.getByTestId('root'))
    expect(style.getPropertyValue('--mt-bg-canvas').trim()).toBe('#09090b')
  })

  it('applies base.css', () => {
    render(
      <div className="motet" data-testid="root">
        <span data-testid="child" />
      </div>,
    )

    // `.motet { line-height: 1.5 }` is base.css only; preflight sets
    // `line-height: inherit` and tokens set no line-height at all. jsdom
    // resolves the unitless ratio against a default font, hence the exact
    // number is not portable — asserting a keyword>number is what matters.
    expect(getComputedStyle(screen.getByTestId('root')).lineHeight).not.toBe('normal')
    expect(getComputedStyle(screen.getByTestId('child')).color).toBe('rgb(245, 245, 247)')
  })

  it('applies preflight.css, re-rooted', () => {
    render(
      <div className="motet" data-testid="root">
        <h2 data-testid="heading">Heading</h2>
      </div>,
    )

    // Preflight's `h2 { font-size: inherit }` collapses to the root's 16px
    // only if the layer is present and re-rooted; base.css never sizes headings.
    expect(getComputedStyle(screen.getByTestId('heading')).fontSize).toBe('16px')
    expect(getComputedStyle(screen.getByTestId('heading')).fontWeight).toBe('400')
  })

  it('applies the inline utilities from the test fixture', () => {
    render(
      <div className="motet">
        <span className="p-4" data-testid="padded" />
        <span className="font-medium" data-testid="weighted" />
      </div>,
    )

    expect(getComputedStyle(screen.getByTestId('padded')).paddingTop).toBe('16px')
    expect(getComputedStyle(screen.getByTestId('weighted')).fontWeight).toBe('500')
  })

  it('applies the markdown base rules', () => {
    render(
      <div className="motet">
        <div className="motet-markdown" data-testid="md">
          <p data-testid="paragraph">{'line one\nline two'}</p>
          <pre>
            <code data-testid="code">{'const a = 1'}</code>
          </pre>
        </div>
      </div>,
    )

    // `.motet-markdown { white-space: pre-line }` is base.css only, and
    // `.motet-markdown pre { white-space: pre }` takes it back for code.
    expect(getComputedStyle(screen.getByTestId('md')).whiteSpace).toBe('pre-line')
    expect(getComputedStyle(screen.getByTestId('code')).whiteSpace).toBe('pre')
    // Proof the rule reached the paragraph child too, not just the container.
    expect(getComputedStyle(screen.getByTestId('paragraph')).whiteSpace).toBe('pre-line')
  })

  it('applies the portal wrapper rule that surfaced the staleness', () => {
    render(<div className="motet" data-motet-portal data-testid="portal" />)

    const style = getComputedStyle(screen.getByTestId('portal'))
    expect(style.display).toBe('contents')
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)')
  })
})
