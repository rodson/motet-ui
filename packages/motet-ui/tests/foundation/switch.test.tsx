import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Switch } from '@/components/foundation/switch'

describe('Switch', () => {
  it('exposes role=switch with aria-checked', () => {
    render(<Switch label="Streaming" defaultChecked />)
    expect(screen.getByRole('switch', { name: 'Streaming' })).toHaveAttribute('aria-checked', 'true')
  })

  it('toggles uncontrolled on click, Space and Enter', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    render(<Switch label="Streaming" onCheckedChange={onCheckedChange} />)
    const sw = screen.getByRole('switch')
    expect(sw).toHaveAttribute('aria-checked', 'false')
    await user.click(sw)
    expect(sw).toHaveAttribute('aria-checked', 'true')
    sw.focus()
    await user.keyboard(' ')
    expect(sw).toHaveAttribute('aria-checked', 'false')
    await user.keyboard('{Enter}')
    expect(sw).toHaveAttribute('aria-checked', 'true')
    expect(onCheckedChange.mock.calls).toEqual([[true], [false], [true]])
  })

  it('stays put when controlled and the parent does not update', async () => {
    const onCheckedChange = vi.fn()
    render(<Switch label="x" checked={false} onCheckedChange={onCheckedChange} />)
    await userEvent.click(screen.getByRole('switch'))
    expect(onCheckedChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false')
  })

  it('does not toggle when disabled', async () => {
    const onCheckedChange = vi.fn()
    render(<Switch label="x" disabled onCheckedChange={onCheckedChange} />)
    await userEvent.click(screen.getByRole('switch'))
    expect(onCheckedChange).not.toHaveBeenCalled()
  })

  it('merges className on the root and forwards ref', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Switch ref={ref} label="x" className="custom-x" size="sm" />)
    expect(ref.current).toBe(screen.getByRole('switch'))
    expect(ref.current?.classList.contains('custom-x')).toBe(true)
  })

  it('has no a11y violations', async () => {
    const { container } = render(<Switch label="Streaming" description="Stream tokens" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
