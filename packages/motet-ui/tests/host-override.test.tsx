import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from '@/components/foundation/button'
import { Input } from '@/components/foundation/input'

/**
 * Review Focus 1 and 3: Motet's base styles must lose to a host's own Tailwind
 * utilities at equal specificity, and nothing may reach outside `.motet`.
 * (Its state variants rank above host utilities instead; see the second
 * describe block below, Rulings 83 and 92.)
 *
 * The stylesheet below is what a Tailwind v4 host emits: an order statement,
 * preflight in `base`, and utilities in `utilities`. Both are cases Motet must
 * survive, and each has bitten this pipeline once:
 *
 * - a host `base` rule wins over any `base.*` sublayer, so Motet's defaults had
 *   to move into `components.motet-*`;
 * - a host utility must beat the same Motet base utility, because Motet
 *   compiles its base utilities into a sublayer of `components`.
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

/**
 * Ruling 83: a host that compiles one of Motet's base utilities puts it in
 * `utilities`, above every `components.*` sublayer. Motet's state variant of
 * the same property sits in `motet-states`, after `utilities`, so it still
 * applies in that state. (jsdom resolves layers, `:focus-within` and
 * `:disabled`; `:hover` is covered structurally in `styles-pipeline.test.ts`
 * and in the browser.)
 */
function installHostUtilities(css: string): () => void {
  const style = document.createElement('style')
  style.textContent = `@layer theme, base, components, utilities;\n@layer utilities {\n${css}\n}`
  document.head.append(style)
  return () => style.remove()
}

describe('Motet state variants against host utilities', () => {
  it("keeps the Input's focus border when the host compiles its resting border", async () => {
    const remove = installHostUtilities(`
      .bg-transparent { background-color: transparent; }
      .border-\\[var\\(--mt-border-default\\)\\] { border-color: var(--mt-border-default); }
    `)
    try {
      render(
        <div className="motet">
          <Input aria-label="Name" />
        </div>,
      )
      const field = screen.getByLabelText('Name')
      const frame = field.parentElement as HTMLElement
      expect(frame.className).toContain('border-[var(--mt-border-default)]')
      expect(getComputedStyle(frame).borderTopColor).toBe('rgba(255, 255, 255, 0.11)')

      field.focus()
      // `--mt-text-primary` in Obsidian; before Ruling 83 the host's resting border stayed.
      expect(getComputedStyle(frame).borderTopColor).toBe('rgb(245, 245, 247)')
    } finally {
      remove()
    }
  })

  it("keeps a disabled Button's opacity over a host base utility in className", () => {
    const remove = installHostUtilities(`.opacity-90 { opacity: 0.9; }`)
    try {
      render(
        <div className="motet">
          <Button className="opacity-90">On</Button>
          <Button className="opacity-90" disabled>
            Off
          </Button>
        </div>,
      )
      // tailwind-merge keeps both: `opacity-90` and `disabled:opacity-45` are different variants.
      expect(getComputedStyle(screen.getByRole('button', { name: 'On' })).opacity).toBe('0.9')
      expect(getComputedStyle(screen.getByRole('button', { name: 'Off' })).opacity).toBe('0.45')
    } finally {
      remove()
    }
  })

  it("reaches Input's inner frame through tokens set in className", () => {
    // `className` lands on Input's outer wrapper; the frame's states read
    // `--mt-*` tokens, which inherit from it (the docs' route for the Input family).
    const remove = installHostUtilities(`
      .\\[--mt-border-default\\:rgb\\(4\\,5\\,6\\)\\] { --mt-border-default: rgb(4,5,6); }
      .\\[--mt-text-primary\\:rgb\\(1\\,2\\,3\\)\\] { --mt-text-primary: rgb(1,2,3); }
    `)
    try {
      render(
        <div className="motet">
          <Input aria-label="Name" className="[--mt-border-default:rgb(4,5,6)] [--mt-text-primary:rgb(1,2,3)]" />
        </div>,
      )
      const field = screen.getByLabelText('Name')
      const frame = field.parentElement as HTMLElement
      expect(frame.parentElement?.className).toContain('[--mt-text-primary:rgb(1,2,3)]')
      expect(getComputedStyle(frame).borderTopColor).toBe('rgb(4, 5, 6)')
      field.focus()
      expect(getComputedStyle(frame).borderTopColor).toBe('rgb(1, 2, 3)')
    } finally {
      remove()
    }
  })

  it('lets a host className with the same variant replace Motet\'s', () => {
    const remove = installHostUtilities(`.disabled\\:opacity-80:disabled { opacity: 0.8; }`)
    try {
      render(
        <div className="motet">
          <Button className="disabled:opacity-80" disabled>
            Off
          </Button>
        </div>,
      )
      const button = screen.getByRole('button', { name: 'Off' })
      // `cn()` drops Motet's own `disabled:opacity-45`, so the host rule is the only one left.
      expect(button.className).not.toContain('disabled:opacity-45')
      expect(getComputedStyle(button).opacity).toBe('0.8')
    } finally {
      remove()
    }
  })
})
