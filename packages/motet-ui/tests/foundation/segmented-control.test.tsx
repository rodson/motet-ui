import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { SegmentedControl } from '@/components/foundation/segmented-control'

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
] as const

describe('SegmentedControl', () => {
  it('renders a radiogroup of radios with aria-checked', () => {
    render(<SegmentedControl aria-label="Mode" options={[...options]} defaultValue="b" />)
    expect(screen.getByRole('radiogroup', { name: 'Mode' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Beta' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Alpha' })).toHaveAttribute('aria-checked', 'false')
  })

  it('only the active radio is tabbable', () => {
    render(<SegmentedControl options={[...options]} defaultValue="b" />)
    expect(screen.getByRole('radio', { name: 'Alpha' })).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('radio', { name: 'Beta' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('radio', { name: 'Gamma' })).toHaveAttribute('tabindex', '-1')
  })

  it('arrow keys move focus and selection, wrapping; Home/End jump', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SegmentedControl options={[...options]} defaultValue="a" onChange={onChange} />)
    screen.getByRole('radio', { name: 'Alpha' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Beta' })).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'Beta' })).toHaveAttribute('aria-checked', 'true')
    await user.keyboard('{End}')
    expect(screen.getByRole('radio', { name: 'Gamma' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Alpha' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'Gamma' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(onChange.mock.calls.map((c) => c[0])).toEqual(['b', 'c', 'a', 'c', 'a'])
  })

  it('click selects once', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl options={[...options]} defaultValue="a" onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Gamma' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('c')
  })

  it('works controlled', async () => {
    function Host() {
      const [v, setV] = useState<'a' | 'b' | 'c'>('a')
      return <SegmentedControl options={[...options]} value={v} onChange={setV} />
    }
    render(<Host />)
    await userEvent.click(screen.getByRole('radio', { name: 'Beta' }))
    expect(screen.getByRole('radio', { name: 'Beta' })).toHaveAttribute('aria-checked', 'true')
  })

  it('merges className on the root', () => {
    render(<SegmentedControl options={[...options]} className="custom-x" />)
    expect(screen.getByRole('radiogroup').classList.contains('custom-x')).toBe(true)
  })

  it('has no a11y violations', async () => {
    const { container } = render(
      <SegmentedControl aria-label="Mode" options={[...options]} defaultValue="a" />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
