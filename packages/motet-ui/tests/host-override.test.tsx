import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

// Asserted by `styles-pipeline.test.ts` to never reach the shipped stylesheet.
export const PIPELINE_MARKER_CLASS = 'pipeline-probe-class'

/**
 * Review Focus 1 and 3: the npm stylesheet must lose to a host's own Tailwind
 * utilities at equal specificity, and must not reach outside `.motet`.
 *
 * The stylesheet below is what a Tailwind v4 host emits: a layer-order
 * statement plus utilities in the `utilities` layer. Motet's utilities ship in
 * the `components` layer (as its sublayer), which precedes `utilities` in that
 * order, so the host wins without either side adding specificity.
 */
function installHostStylesheet(): () => void {
  const style = document.createElement('style')
  style.textContent = `
    @layer theme, base, components, utilities;
    @layer utilities {
      .p-4 { padding: 40px; }
    }
  `
  document.head.append(style)
  return () => style.remove()
}

describe('host override', () => {
  it('lets a host utility beat the same Motet utility', () => {
    const remove = installHostStylesheet()
    try {
      render(
        <div className="motet" data-testid="root">
          <div className="p-4" data-testid="child" />
        </div>,
      )

      expect(getComputedStyle(screen.getByTestId('child')).paddingTop).toBe('40px')
    } finally {
      remove()
    }
  })

  it('applies Motet utilities when the host defines nothing', () => {
    render(
      <div className="motet" data-testid="root">
        <div className="p-4" data-testid="child" />
      </div>,
    )

    expect(getComputedStyle(screen.getByTestId('child')).paddingTop).toBe('16px')
  })

  it('does not leak Motet utilities outside a motet root', () => {
    render(<div className="p-4" data-testid="outside" />)

    expect(getComputedStyle(screen.getByTestId('outside')).paddingTop).toBe('0px')
  })
})
