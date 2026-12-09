import { render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { compileHostStylesheet, injectStyle, loadDist, readDistStyles } from './dist'

/**
 * Review Focus 1 and 3 against a real Tailwind v4 host: the host stylesheet is
 * compiled with `@tailwindcss/postcss` (default layers, preflight, its own
 * token and utilities) and injected BEFORE the built Motet stylesheet, the
 * order that is worst for Motet. The existing `tests/host-override.test.tsx`
 * covers the layer mechanics with a hand-written host; this one covers the
 * real compiler output against the built bundle.
 */
let api: Awaited<ReturnType<typeof loadDist>>
let hostCss: string
const removers: Array<() => void> = []

beforeAll(async () => {
  api = await loadDist()
  hostCss = await compileHostStylesheet()
})
afterEach(() => removers.splice(0).forEach((remove) => remove()))

function mountWithHost(ui: React.ReactElement) {
  removers.push(injectStyle(hostCss), injectStyle(readDistStyles()))
  return render(ui)
}

describe('built package inside a Tailwind v4 host', () => {
  it('compiles a host with its own token and utilities', () => {
    expect(hostCss).toContain('@layer theme, base, components, utilities;')
    expect(hostCss).toMatch(/\.bg-surface\s*{[^}]*var\(--bg-surface\)/)
  })

  it("lets the host's className replace the component's own value (npm build)", () => {
    const { MetricCard } = api
    mountWithHost(
      <div className="motet">
        <MetricCard label="L" value="1" className="p-10" data-testid="plain" />
      </div>,
    )
    // twMerge drops the component's own `p-4` for `p-10`: the host value applies.
    // The host's 0.5rem spacing is scoped away inside `.motet`, so 10 steps = 40px.
    expect(getComputedStyle(screen.getByTestId('plain')).paddingTop).toBe('40px')
  })

  it("lets a host utility beat a component rule that is still in the cascade", () => {
    const { MetricCard } = api
    mountWithHost(
      <div className="motet">
        <MetricCard label="L" value="1" className="px-10" data-testid="longhand" />
      </div>,
    )
    // `px-10` does not displace `p-4`, so both rules reach the cascade: the
    // component's `padding` shorthand (components layer, injected last) must lose
    // to the host's `padding-inline` (utilities layer).
    const longhand = getComputedStyle(screen.getByTestId('longhand'))
    expect(longhand.paddingLeft).toBe('40px')
    expect(longhand.paddingRight).toBe('40px')
    expect(longhand.paddingTop).toBe('16px')
  })

  it("lets a utility built on the host's own token beat the component's surface", () => {
    const { EmptyState } = api
    mountWithHost(
      <div className="motet">
        <EmptyState title="E" className="bg-surface" data-testid="bg" />
      </div>,
    )
    expect(getComputedStyle(screen.getByTestId('bg')).backgroundColor).toBe('rgb(18, 52, 86)')
  })

  it('applies the same className win on a portaled overlay', async () => {
    const { Modal } = api
    mountWithHost(
      <div className="motet">
        <Modal open onClose={() => {}} title="T" className="bg-surface">
          x
        </Modal>
      </div>,
    )
    const dialog = await screen.findByRole('dialog')
    expect(getComputedStyle(dialog).backgroundColor).toBe('rgb(18, 52, 86)')
  })

  it("keeps a state variant above the host's copy of its base utility", () => {
    const { Input } = api
    // Ruling 83: the host emits `.border-[var(--mt-border-default)]` into
    // `utilities`; Motet's `focus-within:` partner sits in `motet-states`.
    expect(hostCss).toContain('.border-\\[var\\(--mt-border-default\\)\\]')
    mountWithHost(
      <div className="motet">
        <Input aria-label="Name" />
      </div>,
    )
    const field = screen.getByLabelText('Name')
    const frame = field.parentElement as HTMLElement
    expect(getComputedStyle(frame).borderTopColor).toBe('rgba(255, 255, 255, 0.11)')
    field.focus()
    expect(getComputedStyle(frame).borderTopColor).toBe('rgb(245, 245, 247)')
  })

  it('still styles Motet components under the host preflight', () => {
    const { Button } = api
    mountWithHost(
      <div className="motet">
        <Button variant="secondary">Go</Button>
      </div>,
    )
    const button = getComputedStyle(screen.getByRole('button'))
    expect(button.backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(button.borderTopStyle).toBe('solid')
    expect(button.borderTopColor).toBe('rgba(255, 255, 255, 0.06)')
    expect(button.height).toBe('36px')
  })

  it("leaves the host's tokens and elements outside .motet untouched", () => {
    const { Button } = api
    mountWithHost(
      <>
        <section data-testid="outside">
          <h1 data-testid="outside-h1">Host heading</h1>
          <div className="bg-surface p-10" data-testid="outside-box" />
          <button data-testid="outside-button">Host button</button>
        </section>
        <div className="motet">
          <Button>Motet</Button>
        </div>
      </>,
    )
    const outside = screen.getByTestId('outside')
    const token = (el: HTMLElement, name: string) => getComputedStyle(el).getPropertyValue(name).trim()

    // The host's own token is intact and drives its own utility.
    expect(token(outside, '--bg-surface')).toBe('rgb(18, 52, 86)')
    expect(getComputedStyle(screen.getByTestId('outside-box')).backgroundColor).toBe('rgb(18, 52, 86)')
    // Motet's Tailwind theme variables stay inside `.motet`; the host's win outside.
    expect(token(outside, '--spacing')).toBe('0.5rem')
    expect(token(document.querySelector('.motet') as HTMLElement, '--spacing')).toBe('0.25rem')
    expect(getComputedStyle(screen.getByTestId('outside-box')).paddingTop).toBe('80px')
    // Host element rules and preflight are not overridden by Motet's.
    expect(getComputedStyle(screen.getByTestId('outside-h1')).fontSize).toBe('32px')
    expect(getComputedStyle(screen.getByTestId('outside-button')).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    expect(token(screen.getByTestId('outside-button'), '--mt-bg-surface')).toBe('')
  })
})
