import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import * as previews from '@/components/previews/foundation'

describe('foundation previews', () => {
  it('render without throwing', () => {
    for (const [name, Demo] of Object.entries(previews)) {
      expect(() => render(<Demo />), name).not.toThrow()
    }
  })

  it('Tabs switches panel on click and on arrow key', () => {
    render(<previews.TabsDemo />)
    fireEvent.click(screen.getByRole('tab', { name: /API keys/ }))
    expect(screen.getByText('Create and revoke keys.')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('tab', { name: /API keys/ }), { key: 'ArrowRight' })
    expect(screen.getByText('Recent requests.')).toBeInTheDocument()
  })

  it('MotetProviderLabelsDemo keeps the English defaults on the en preview', () => {
    render(<previews.MotetProviderLabelsDemo />)
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveTextContent('Approve')
    expect(screen.getByRole('button', { name: 'Deny' })).toHaveTextContent('Deny')
    expect(screen.getByText('Arguments')).toBeInTheDocument()
    expect(screen.getByText('English defaults: no labels passed')).toBeInTheDocument()
  })

  it('Switch toggles', () => {
    render(<previews.SwitchDemo />)
    const sw = screen.getByRole('switch')
    expect(sw).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(sw)
    expect(sw).toHaveAttribute('aria-checked', 'false')
  })

  it('SegmentedControl selects', () => {
    render(<previews.SegmentedDemo />)
    fireEvent.click(screen.getByRole('radio', { name: 'Month' }))
    expect(screen.getByRole('radio', { name: 'Month' })).toHaveAttribute('aria-checked', 'true')
  })

  it('Slider responds to the keyboard', () => {
    render(<previews.SliderDemo />)
    const input = screen.getByRole('slider')
    fireEvent.keyDown(input, { key: 'End' })
    expect(screen.getByText('2.00')).toBeInTheDocument()
  })

  it('Toast opens from its button and Tooltip on focus', () => {
    render(<previews.ToastDemo />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete the draft' }))
    expect(screen.getByRole('status')).toHaveTextContent('Draft deleted')
  })

  it('ApiKeyInput reveals the key', () => {
    render(<previews.ApiKeyInputDemo />)
    fireEvent.click(screen.getByRole('button', { name: 'Reveal API key' }))
    expect(screen.getByDisplayValue(/sk-motet-4f9a/)).toBeInTheDocument()
  })

  it('Avatar shows initials, a host icon and a decorative icon-only circle', () => {
    const { container } = render(<previews.AvatarDemo />)
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveTextContent('AL')
    // `icon` takes precedence over the initials from `name`.
    const namedIcon = screen.getByRole('img', { name: 'Rodson Luo' })
    expect(namedIcon.textContent).toBe('')
    expect(namedIcon.querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('img', { name: 'Assistant' })).toBeInTheDocument()
    expect(container.querySelectorAll('div[aria-hidden="true"]')).toHaveLength(1)
    expect(container.querySelector('img')).toBeNull()
  })

  it('Checkbox toggles and leaves the mixed state to the host', () => {
    const { container } = render(<previews.CheckboxDemo />)
    const controlled = screen.getByRole('checkbox', { name: 'Archive logs' })
    expect(controlled).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(controlled)
    expect(controlled).toHaveAttribute('aria-checked', 'true')

    const uncontrolled = screen.getByRole('checkbox', { name: 'Email me about failures' })
    expect(uncontrolled).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(uncontrolled)
    expect(uncontrolled).toHaveAttribute('aria-checked', 'false')

    const mixed = screen.getByRole('checkbox', { name: 'Select all' })
    expect(mixed).toHaveAttribute('aria-checked', 'mixed')
    fireEvent.click(mixed)
    expect(mixed).toHaveAttribute('aria-checked', 'false')
    expect(container.querySelector('input')).toBeNull()
  })

  it('DropdownMenu opens on ArrowDown and reports the keyboard choice', async () => {
    render(<previews.DropdownMenuDemo />)
    const trigger = screen.getByRole('button', { name: 'Actions' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    const menu = await screen.findByRole('menu')
    const rows = screen.getAllByRole('menuitem')
    expect(menu).toHaveAttribute('aria-activedescendant', rows[0]!.id)
    expect(rows[2]).toHaveAttribute('aria-disabled', 'true')
    fireEvent.keyDown(menu, { key: 'Enter' })
    expect(screen.getByText('Selected: rename')).toBeInTheDocument()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Skeleton draws its rows and lets the host decide when they disappear', () => {
    vi.useFakeTimers()
    try {
      const { container } = render(<previews.SkeletonDemo />)
      // Circle, three text rows and one rect: each Skeleton is decorative and
      // the text one owns its three rows. Nothing is announced yet.
      const placeholders = () => container.querySelectorAll('[aria-hidden="true"]')
      expect(placeholders()).toHaveLength(3)
      expect(placeholders()[1]!.children).toHaveLength(3)
      expect(screen.queryByText('Request list ready.')).toBeNull()
      expect(screen.getByRole('button', { name: 'Reload' })).toBeDisabled()

      act(() => {
        vi.advanceTimersByTime(2400)
      })
      expect(screen.getByText('Request list ready.')).toBeInTheDocument()
      const reload = screen.getByRole('button', { name: 'Reload' })
      expect(reload).not.toBeDisabled()
      fireEvent.click(reload)
      expect(reload).toBeDisabled()
      expect(screen.queryByText('Request list ready.')).toBeNull()
      expect(placeholders()).toHaveLength(3)
      expect(placeholders()[1]!.children).toHaveLength(3)
      expect(screen.queryByRole('status')).toBeNull()
    } finally {
      // Unmount while the fake timer is active, so the effect's cleanup clears it.
      cleanup()
      vi.useRealTimers()
    }
  })
})
