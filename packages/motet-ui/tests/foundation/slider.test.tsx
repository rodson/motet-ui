import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Slider } from '@/components/foundation/slider'

describe('Slider', () => {
  it('renders a native range input with defaults 0..100', () => {
    render(<Slider label="Temp" />)
    const input = screen.getByRole('slider', { name: 'Temp' })
    expect(input).toHaveAttribute('type', 'range')
    expect(input).toHaveAttribute('min', '0')
    expect(input).toHaveAttribute('max', '100')
    expect(input).toHaveAttribute('step', '1')
  })

  it('moves by step with arrow keys (uncontrolled) and reports onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Slider label="Temp" defaultValue={10} step={5} onChange={onChange} />)
    const input = screen.getByRole('slider')
    input.focus()
    await user.keyboard('{ArrowRight}')
    expect(input).toHaveValue('15')
    await user.keyboard('{ArrowUp}')
    expect(input).toHaveValue('20')
    await user.keyboard('{ArrowLeft}{ArrowDown}{ArrowDown}')
    expect(input).toHaveValue('5')
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([15, 20, 15, 10, 5])
  })

  it('handles Home, End, PageUp, PageDown and clamps', async () => {
    const user = userEvent.setup()
    render(<Slider label="T" defaultValue={50} min={0} max={100} step={2} />)
    const input = screen.getByRole('slider')
    input.focus()
    await user.keyboard('{PageUp}')
    expect(input).toHaveValue('70')
    await user.keyboard('{PageDown}{PageDown}{PageDown}{PageDown}')
    expect(input).toHaveValue('0')
    await user.keyboard('{ArrowLeft}')
    expect(input).toHaveValue('0')
    await user.keyboard('{End}')
    expect(input).toHaveValue('100')
    await user.keyboard('{ArrowRight}')
    expect(input).toHaveValue('100')
    await user.keyboard('{Home}')
    expect(input).toHaveValue('0')
  })

  it('avoids floating-point drift for fractional steps', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Slider label="T" min={0} max={1} step={0.1} defaultValue={0.2} onChange={onChange} />)
    screen.getByRole('slider').focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(0.3)
  })

  it('is controlled when value is given', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Slider label="T" value={30} onChange={onChange} />)
    const input = screen.getByRole('slider')
    input.focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalledWith(31)
    expect(input).toHaveValue('30')
  })

  it('responds to native input events', () => {
    const onChange = vi.fn()
    render(<Slider label="T" defaultValue={1} onChange={onChange} />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '42' } })
    expect(onChange).toHaveBeenCalledWith(42)
  })

  it('derives aria-valuetext and the readout from formatValue', async () => {
    const user = userEvent.setup()
    render(<Slider label="T" defaultValue={10} formatValue={(n) => `${n} tokens`} />)
    const input = screen.getByRole('slider')
    expect(input).toHaveAttribute('aria-valuetext', '10 tokens')
    input.focus()
    await user.keyboard('{ArrowRight}')
    expect(input).toHaveAttribute('aria-valuetext', '11 tokens')
    expect(screen.getByText('11 tokens')).toBeInTheDocument()
  })

  it('omits aria-valuetext without formatValue', () => {
    render(<Slider label="T" />)
    expect(screen.getByRole('slider')).not.toHaveAttribute('aria-valuetext')
  })

  it('merges className on the root and forwards ref', () => {
    const ref = createRef<HTMLDivElement>()
    const { container } = render(<Slider ref={ref} label="T" className="custom-x" />)
    expect(ref.current).toBe(container.firstElementChild)
    expect(ref.current?.classList.contains('custom-x')).toBe(true)
  })

  it('supports a disabled state that blocks interaction', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container } = render(<Slider label="T" defaultValue={20} disabled onChange={onChange} />)
    const input = screen.getByRole('slider', { name: 'T' })
    expect(input).toBeDisabled()
    expect(container.firstElementChild?.className).toContain('opacity-50')
    input.focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).not.toHaveBeenCalled()
    expect(input).toHaveValue('20')
  })

  it('renders marks at their percentage positions and highlights the active one', async () => {
    const marks = [
      { value: 0, label: 'low' },
      { value: 1, label: 'medium' },
      { value: 2, label: 'high' },
    ]
    const { container } = render(<Slider label="T" min={0} max={2} defaultValue={1} marks={marks} />)
    const rendered = marks.map((mark) => screen.getByText(mark.label))
    expect(rendered[0]).toHaveStyle({ left: '0%' })
    expect(rendered[1]).toHaveStyle({ left: '50%' })
    expect(rendered[2]).toHaveStyle({ left: '100%' })
    expect(rendered[0]!.parentElement).toHaveAttribute('aria-hidden', 'true')
    expect(rendered[1]!.className).toContain('text-[var(--mt-text-primary)]')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders a filled or hollow marker at each mark stop on the track', () => {
    const marks = [
      { value: 0, label: 'low' },
      { value: 1, label: 'medium' },
      { value: 2, label: 'high' },
    ]
    const { container } = render(<Slider label="T" min={0} max={2} defaultValue={1} marks={marks} />)
    const ticks = container.querySelectorAll('[data-mt-slider-tick]')
    expect(ticks).toHaveLength(3)
    expect(ticks[0]).toHaveStyle({ left: '0%' })
    expect(ticks[1]).toHaveStyle({ left: '50%' })
    expect(ticks[2]).toHaveStyle({ left: '100%' })
    expect(ticks[0]!.className).toContain('bg-[var(--mt-accent-solid)]')
    expect(ticks[1]!.className).toContain('bg-[var(--mt-accent-solid)]')
    expect(ticks[2]!.className).not.toContain('bg-[var(--mt-accent-solid)]')
    expect(ticks[0]!.parentElement).toHaveAttribute('aria-hidden', 'true')
  })

  it('does not fill any stop marker when disabled', () => {
    const marks = [
      { value: 0, label: 'low' },
      { value: 1, label: 'medium' },
      { value: 2, label: 'high' },
    ]
    const { container } = render(<Slider label="T" min={0} max={2} defaultValue={2} disabled marks={marks} />)
    const ticks = container.querySelectorAll('[data-mt-slider-tick]')
    expect(ticks).toHaveLength(3)
    for (const tick of ticks) {
      expect(tick.className).not.toContain('bg-[var(--mt-accent-solid)]')
    }
  })

  it('has no a11y violations', async () => {
    const { container } = render(<Slider label="Temperature" defaultValue={5} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
