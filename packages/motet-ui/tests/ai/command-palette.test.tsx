import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { CommandPalette, type CommandItem } from '@/components/ai/command-palette'

const makeItems = (onSelect: () => void = () => {}): CommandItem[] => [
  { id: 'new', group: 'Actions', label: 'New chat', hint: 'N', onSelect },
  { id: 'theme', group: 'Actions', label: 'Toggle theme', onSelect },
  { id: 'docs', group: 'Navigate', label: 'Open docs', hint: 'D', icon: <i />, onSelect },
]

function Harness({ items = makeItems(), onOpenChange }: { items?: CommandItem[]; onOpenChange?: (o: boolean) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        open palette
      </button>
      <CommandPalette
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next)
          setOpen(next)
        }}
        items={items}
      />
    </div>
  )
}

describe('CommandPalette', () => {
  it('renders nothing while closed', () => {
    render(<CommandPalette open={false} onOpenChange={() => {}} items={makeItems()} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens as a modal dialog with focus on the search input', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    const input = screen.getByRole('combobox')
    await waitFor(() => expect(input).toHaveFocus())
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('groups options and filters by typing', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    await screen.findByRole('dialog')
    expect(screen.getByRole('group', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Navigate' })).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(3)
    await user.type(screen.getByRole('combobox'), 'theme')
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(1)
    expect(options[0]).toHaveTextContent('Toggle theme')
  })

  it('shows empty text when nothing matches', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    await screen.findByRole('dialog')
    await user.type(screen.getByRole('combobox'), 'zzz')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByText('No results found')).toBeInTheDocument()
  })

  it('supports custom placeholder and emptyText', async () => {
    const user = userEvent.setup()
    render(
      <CommandPalette open onOpenChange={() => {}} items={[]} placeholder="Find…" emptyText="Nothing here" />,
    )
    await screen.findByRole('dialog')
    expect(screen.getByPlaceholderText('Find…')).toBeInTheDocument()
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-activedescendant')
    await user.keyboard('x')
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  it('moves aria-activedescendant with arrows and wraps', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    await screen.findByRole('dialog')
    const input = screen.getByRole('combobox')
    const options = screen.getAllByRole('option')
    expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id)
    await user.keyboard('{ArrowDown}')
    expect(input).toHaveAttribute('aria-activedescendant', options[1]!.id)
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(input).toHaveAttribute('aria-activedescendant', options[2]!.id)
    expect(options[2]).toHaveAttribute('aria-selected', 'true')
  })

  it('runs the active item on Enter, then closes', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    render(<Harness items={makeItems(onSelect)} onOpenChange={onOpenChange} />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    await screen.findByRole('dialog')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('runs an item on click and calls onSelect before closing', async () => {
    const user = userEvent.setup()
    const order: string[] = []
    const items: CommandItem[] = [
      { id: 'x', group: 'G', label: 'Item X', onSelect: () => order.push('select') },
    ]
    render(
      <CommandPalette
        open
        onOpenChange={(o) => order.push(`open:${o}`)}
        items={items}
      />,
    )
    await user.click(await screen.findByRole('option', { name: /Item X/ }))
    expect(order).toEqual(['select', 'open:false'])
  })

  it('closes on Escape and restores focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'open palette' })
    await user.click(opener)
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('closes on backdrop press and the close button', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(dialog.parentElement!)
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    await screen.findByRole('dialog')
    await user.click(screen.getByRole('button', { name: 'Close command palette' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('traps Tab inside the dialog', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    const dialog = await screen.findByRole('dialog')
    for (let i = 0; i < 4; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })

  it('resets the query each time it opens', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    await screen.findByRole('dialog')
    await user.type(screen.getByRole('combobox'), 'docs')
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'open palette' }))
    await screen.findByRole('dialog')
    expect(screen.getByRole('combobox')).toHaveValue('')
  })

  it('renders through a Motet portal', async () => {
    const { container } = render(
      <div className="motet" data-mt-theme="paper">
        <CommandPalette open onOpenChange={() => {}} items={makeItems()} />
      </div>,
    )
    const dialog = await screen.findByRole('dialog')
    expect(container.contains(dialog)).toBe(false)
    const portal = dialog.closest('[data-motet-portal]')
    expect(portal).toHaveClass('motet')
    expect(portal).toHaveAttribute('data-mt-theme', 'paper')
  })

  it('names multi-word groups and walks options in display order', async () => {
    const user = userEvent.setup()
    const noop = () => {}
    const items: CommandItem[] = [
      { id: 'a', group: 'Recent chats', label: 'A', onSelect: noop },
      { id: 'b', group: 'Navigate', label: 'B', onSelect: noop },
      { id: 'c', group: 'Recent chats', label: 'C', onSelect: noop },
    ]
    render(<CommandPalette open onOpenChange={() => {}} items={items} />)
    await screen.findByRole('dialog')
    expect(screen.getByRole('group', { name: 'Recent chats' })).toBeInTheDocument()
    const input = screen.getByRole('combobox')
    // Display order is A, C, B.
    const labels = () =>
      screen.getAllByRole('option').find((o) => o.id === input.getAttribute('aria-activedescendant'))
        ?.textContent
    expect(labels()).toBe('A')
    await user.keyboard('{ArrowDown}')
    expect(labels()).toBe('C')
    await user.keyboard('{ArrowDown}')
    expect(labels()).toBe('B')
    await user.keyboard('{Home}{End}')
    expect(labels()).toBe('B')
    await user.keyboard('{Enter}')
  })

  it('has no a11y violations', async () => {
    render(<CommandPalette open onOpenChange={() => {}} items={makeItems()} />)
    await screen.findByRole('dialog')
    expect(await axe(document.body)).toHaveNoViolations()
  })
})
