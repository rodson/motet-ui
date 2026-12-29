import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Tabs } from '@/components/foundation/tabs'

const items = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
  { value: 'three', label: 'Three' },
]

describe('Tabs', () => {
  it('renders a tablist of tabs with aria-selected, first selected by default', () => {
    render(<Tabs aria-label="Sections" items={items} />)
    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'false')
  })

  it('only the active tab is tabbable', () => {
    render(<Tabs items={items} defaultValue="two" />)
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveAttribute('tabindex', '-1')
  })

  it('arrow keys, Home and End move focus and select', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Tabs items={items} onChange={onChange} />)
    screen.getByRole('tab', { name: 'One' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus()
    expect(onChange.mock.calls.map((c) => c[0])).toEqual(['two', 'three', 'one', 'three'])
  })

  it('click selects once; controlled mode follows the parent', async () => {
    const onChange = vi.fn()
    function Host() {
      const [v, setV] = useState('one')
      return (
        <Tabs
          items={items}
          value={v}
          onChange={(n) => {
            onChange(n)
            setV(n)
          }}
        />
      )
    }
    render(<Host />)
    await userEvent.click(screen.getByRole('tab', { name: 'Three' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveAttribute('aria-selected', 'true')
  })

  it('supports a compact size for dense tab rows', () => {
    render(<Tabs items={items} size="sm" />)
    expect(screen.getByRole('tablist')).toHaveClass('gap-0.5')
    expect(screen.getByRole('tab', { name: 'One' })).toHaveClass('px-2', 'py-2', 'text-xs', 'shrink-0', 'whitespace-nowrap')
  })

  it('merges className on the root', () => {
    render(<Tabs items={items} className="custom-x" />)
    expect(screen.getByRole('tablist').classList.contains('custom-x')).toBe(true)
  })

  it('has no a11y violations', async () => {
    const { container } = render(<Tabs aria-label="Sections" items={items} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
