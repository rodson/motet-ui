import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Input } from '@/components/foundation/input'

describe('Input', () => {
  it('associates the label with the input', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email').tagName).toBe('INPUT')
  })
  it('forwards ref to the input and spreads props onto it', async () => {
    const ref = createRef<HTMLInputElement>()
    const onChange = vi.fn()
    render(<Input ref={ref} placeholder="type" onChange={onChange} />)
    expect(ref.current).toBe(screen.getByPlaceholderText('type'))
    await userEvent.type(ref.current!, 'ab')
    expect(onChange).toHaveBeenCalledTimes(2)
  })
  it('merges className on the root', () => {
    const { container } = render(<Input className="extra" />)
    expect((container.firstElementChild as HTMLElement).classList.contains('extra')).toBe(true)
  })
  it('marks invalid and links the error message', () => {
    render(<Input label="Name" error="Required" />)
    const input = screen.getByLabelText('Name')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    const err = screen.getByText('Required')
    expect(input.getAttribute('aria-describedby')).toContain(err.id)
  })
  it('draws the invalid border in the full danger colour (Ruling 85)', () => {
    // At 60% the border measured 2.48:1 on Obsidian's surface and 2.72:1 on
    // Paper, under WCAG 1.4.11's 3:1 for non-text contrast; the full token clears it.
    render(
      <div className="motet">
        <Input label="Name" error="Required" />
      </div>,
    )
    const frame = screen.getByLabelText('Name').parentElement as HTMLElement
    expect(frame).toHaveClass('border-[var(--mt-status-danger)]')
    expect(frame.className).not.toMatch(/status-danger\)\]\/\d+/)
    // `--mt-status-danger` in Obsidian, at full opacity.
    expect(getComputedStyle(frame).borderTopColor).toBe('rgb(239, 68, 68)')
  })
  it('not invalid without error; shows hint', () => {
    render(<Input label="Name" hint="Optional" />)
    expect(screen.getByLabelText('Name')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByText('Optional')).toBeInTheDocument()
  })
  it('keeps a caller-supplied id and aria-describedby', () => {
    render(<Input label="N" id="mine" aria-describedby="ext" error="bad" />)
    const input = screen.getByLabelText('N')
    expect(input.id).toBe('mine')
    expect(input.getAttribute('aria-describedby')).toContain('ext')
  })
  it('renders icon and right slot', () => {
    render(<Input leftIcon={<i data-testid="l" />} rightSlot={<i data-testid="r" />} />)
    expect(screen.getByTestId('l')).toBeInTheDocument()
    expect(screen.getByTestId('r')).toBeInTheDocument()
  })
  it('has no a11y violations', async () => {
    const { container } = render(<Input label="Email" error="Required" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
