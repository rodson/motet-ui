import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

/**
 * Review Focus 1 and 3: the npm stylesheet must lose to a host's own Tailwind
 * utilities at equal specificity, and must not reach outside `.motet`.
 *
 * The stylesheet below is what a Tailwind v4 host emits: an order statement,
 * preflight in `base`, and utilities in `utilities`. Both are cases Motet must
 * survive, and each has bitten this pipeline once:
 *
 * - a host `base` rule wins over any `base.*` sublayer, so Motet's defaults had
 *   to move into `components.motet-*`;
 * - a host utility must beat the same Motet utility, because Motet compiles
 *   into a sublayer of `components`.
 */
function installHostStylesheet(): () => void {
  const style = document.createElement('style')
  style.textContent = `
    @layer theme, base, components, utilities;
    @layer base {
      *, ::before, ::after { border: 0 solid }
      h1, h2, h3 { font-size: inherit; font-weight: inherit }
    }
    @layer utilities {
      .p-4 { padding: 40px; }
    }
  `
  document.head.append(style)
  return () => style.remove()
}

function withHostStylesheet() {
  const remove = installHostStylesheet()
  return { remove }
}

describe('host override', () => {
  it('lets a host utility beat the same Motet utility', () => {
    const { remove } = withHostStylesheet()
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

  it('keeps Motet defaults under a host preflight that resets everything', () => {
    const { remove } = withHostStylesheet()
    try {
      render(
        <div className="motet" data-testid="root">
          <div className="border" data-testid="bordered" />
          <h1 data-testid="heading">Title</h1>
        </div>,
      )

      // The host's `* { border: 0 solid }` sits directly in `base`, which beats
      // any `base.*` sublayer. Motet's default border colour has to live in
      // `components.motet-base` to survive it.
      expect(getComputedStyle(screen.getByTestId('bordered')).borderTopColor).toBe(
        'rgba(255, 255, 255, 0.06)',
      )
      expect(getComputedStyle(screen.getByTestId('bordered')).borderTopStyle).toBe('solid')
    } finally {
      remove()
    }
  })

  it('keeps Motet typography under a host that styles headings', () => {
    const { remove } = withHostStylesheet()
    try {
      render(
        <div className="motet" data-testid="root">
          <h1 className="text-sm font-medium" data-testid="heading">
            Title
          </h1>
        </div>,
      )

      const heading = getComputedStyle(screen.getByTestId('heading'))
      expect(heading.fontSize).toBe('14px')
      expect(heading.fontWeight).toBe('500')
    } finally {
      remove()
    }
  })
})
