import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DropdownMenu, type DropdownMenuItem } from '@/components/foundation/dropdown-menu'
import { MotetProvider } from '@/components/foundation/provider'
import type { MotetLabels } from '@/lib/motet-labels'

const items: DropdownMenuItem[] = [
  { id: 'rename', label: 'Rename', shortcut: '⌘R' },
  { id: 'duplicate', label: 'Duplicate', shortcut: '⌘D' },
  { id: 'archive', label: 'Archive' },
  { id: 'delete', label: 'Delete', tone: 'danger', shortcut: '⌫' },
]

// jsdom has no layout and no scrollIntoView; stub it for the scroll test.
afterEach(() => {
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView
})

describe('DropdownMenu', () => {
  it('opens a portalled menu and reports onSelect', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    const { container, unmount } = render(
      <div className="motet" data-mt-theme="light">
        <DropdownMenu
          items={items}
          label="Actions"
          onSelect={onSelect}
          onOpenChange={onOpenChange}
        />
      </div>,
    )
    const trigger = screen.getByRole('button', { name: 'Actions' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.click(trigger)
    const menu = await screen.findByRole('menu')
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(trigger).toHaveAttribute('aria-controls', menu.id)
    expect(menu).toHaveAttribute('tabindex', '-1')
    await waitFor(() => expect(menu).toHaveFocus())
    const rows = screen.getAllByRole('menuitem')
    expect(rows).toHaveLength(4)
    expect(menu).toHaveAttribute('aria-activedescendant', rows[0]!.id)
    expect(container.contains(menu)).toBe(false)
    const portal = menu.closest('[data-motet-portal]')
    expect(portal).toHaveClass('motet')
    expect(portal).toHaveAttribute('data-mt-theme', 'light')

    await user.click(rows[2]!)
    expect(onSelect).toHaveBeenCalledWith('archive')
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.queryByRole('menu')).toBeNull()
    unmount()

    // defaultOpen opens without a click; a controlled open stays with the host.
    const defaultOpen = render(<DropdownMenu items={items} label="Actions" defaultOpen />)
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    defaultOpen.unmount()
    const controlled = render(<DropdownMenu items={items} label="Actions" open={false} onOpenChange={onOpenChange} />)
    await user.click(screen.getByRole('button', { name: 'Actions' }))
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(screen.queryByRole('menu')).toBeNull()
    controlled.unmount()
  })

  it('skips disabled items with Arrow Home End', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const gated: DropdownMenuItem[] = [
      { ...items[0]!, disabled: true },
      items[1]!,
      { ...items[2]!, disabled: true },
      items[3]!,
    ]
    render(<DropdownMenu items={gated} label="Actions" onSelect={onSelect} />)
    await user.click(screen.getByRole('button', { name: 'Actions' }))
    const menu = await screen.findByRole('menu')
    const rows = screen.getAllByRole('menuitem')
    expect(rows[0]).toHaveAttribute('aria-disabled', 'true')
    expect(rows[2]).toHaveAttribute('aria-disabled', 'true')
    expect(menu).toHaveAttribute('aria-activedescendant', rows[1]!.id)

    await user.click(rows[0]!)
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Home}')
    expect(menu).toHaveAttribute('aria-activedescendant', rows[1]!.id)
    await user.keyboard('{ArrowUp}')
    expect(menu).toHaveAttribute('aria-activedescendant', rows[3]!.id)
    await user.keyboard('{ArrowDown}')
    expect(menu).toHaveAttribute('aria-activedescendant', rows[1]!.id)
    await user.keyboard('{ArrowUp}{End}')
    expect(menu).toHaveAttribute('aria-activedescendant', rows[3]!.id)
    expect(menu).not.toHaveAttribute('aria-activedescendant', rows[0]!.id)
    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledWith('delete')
  })

  it('closes on Escape with focus restored and on outside click', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <DropdownMenu items={items} label="Actions" />
        <button type="button">elsewhere</button>
      </div>,
    )
    const trigger = screen.getByRole('button', { name: 'Actions' })
    await user.click(trigger)
    await screen.findByRole('menu')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await screen.findByRole('menu')
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('names a custom trigger from its content, an aria-label, or the default text', () => {
    const custom = render(<DropdownMenu items={items} trigger={<span>更多操作</span>} defaultOpen />)
    const trigger = screen.getByRole('button', { name: '更多操作' })
    expect(trigger).not.toHaveAttribute('aria-label')
    expect(screen.getByRole('menu', { name: 'Menu' })).toBeInTheDocument()
    custom.unmount()

    const labelled = render(<DropdownMenu items={items} aria-label="More actions" />)
    expect(screen.getByRole('button', { name: 'More actions' })).toHaveAttribute(
      'aria-label',
      'More actions',
    )
    expect(labelled.container.firstChild).not.toHaveAttribute('aria-label')
    labelled.unmount()

    render(<DropdownMenu items={items} />)
    expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument()
  })

  it('uses provider labels for the default trigger and the menu container', () => {
    const labels: MotetLabels = { menu: '操作菜单' }
    const first = render(
      <MotetProvider labels={labels}>
        <DropdownMenu items={items} defaultOpen />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '操作菜单' })).toBeInTheDocument()
    expect(screen.getByRole('menu', { name: '操作菜单' })).toBeInTheDocument()
    first.unmount()

    // `label`, a host `aria-label` and a custom trigger still win.
    const withLabel = render(
      <MotetProvider labels={labels}>
        <DropdownMenu items={items} label="Actions" defaultOpen />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: 'Actions' })).not.toHaveAttribute('aria-label')
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeInTheDocument()
    withLabel.unmount()

    const withAria = render(
      <MotetProvider labels={labels}>
        <DropdownMenu items={items} aria-label="More actions" defaultOpen />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: 'More actions' })).toHaveAttribute(
      'aria-label',
      'More actions',
    )
    expect(withAria.container.firstChild).not.toHaveAttribute('aria-label')
    expect(screen.getByRole('menu', { name: '操作菜单' })).toBeInTheDocument()
    withAria.unmount()

    const custom = render(
      <MotetProvider labels={labels}>
        <DropdownMenu items={items} trigger={<span>更多操作</span>} defaultOpen />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '更多操作' })).not.toHaveAttribute('aria-label')
    expect(screen.getByRole('menu', { name: '操作菜单' })).toBeInTheDocument()
    custom.unmount()

    // A non-string provider label renders in the trigger but names the menu in English.
    const nonString = render(
      <MotetProvider labels={{ menu: <strong>操作菜单</strong> }}>
        <DropdownMenu items={items} defaultOpen />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '操作菜单' })).toBeInTheDocument()
    expect(screen.getByRole('menu', { name: 'Menu' })).toBeInTheDocument()
    nonString.unmount()

    // No labels leaves the English default in both places.
    render(
      <MotetProvider>
        <DropdownMenu items={items} defaultOpen />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument()
    expect(screen.getByRole('menu', { name: 'Menu' })).toBeInTheDocument()
  })

  it('scrolls once on open and once per active change without losing focus', async () => {
    const user = userEvent.setup()
    const scrolled: string[] = []
    const scrollIntoView = vi.fn(function (this: HTMLElement) {
      scrolled.push(this.id)
    })
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    render(<DropdownMenu items={items} label="Actions" />)
    await user.click(screen.getByRole('button', { name: 'Actions' }))
    const menu = await screen.findByRole('menu')
    await waitFor(() => expect(menu).toHaveFocus())
    const rows = screen.getAllByRole('menuitem')
    expect(scrollIntoView).toHaveBeenCalledTimes(1)

    await user.keyboard('{ArrowDown}')
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{ArrowDown}')
    expect(menu).toHaveAttribute('aria-activedescendant', rows[3]!.id)
    expect(menu).toHaveFocus()
    expect(scrollIntoView).toHaveBeenCalledTimes(4)
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest' })
    expect(scrolled).toEqual([rows[0]!.id, rows[1]!.id, rows[2]!.id, rows[3]!.id])
  })

  it('closes and restores focus after onSelect', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<DropdownMenu items={items} label="Actions" onSelect={onSelect} />)
    const trigger = screen.getByRole('button', { name: 'Actions' })
    await user.click(trigger)
    await screen.findByRole('menu')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenCalledWith('duplicate')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('renders shortcut hints with axe clean', async () => {
    const user = userEvent.setup()
    const { container, baseElement } = render(
      <DropdownMenu items={items} label="Actions" />,
    )
    expect(await axe(container)).toHaveNoViolations()
    await user.click(screen.getByRole('button', { name: 'Actions' }))
    await screen.findByRole('menu')
    expect(screen.getByText('⌘R').tagName).toBe('KBD')
    expect(screen.getByText('⌫').tagName).toBe('KBD')
    const danger = screen.getByRole('menuitem', { name: /Delete/ })
    expect(danger.className).toContain('var(--mt-status-danger)')
    expect(danger.querySelector('kbd')).toHaveTextContent('⌫')
    expect(await axe(baseElement, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })

  it('renders on the server without window', () => {
    const spy = vi.spyOn(document, 'querySelector')
    vi.stubGlobal('window', undefined)
    try {
      const html = renderToString(<DropdownMenu items={items} label="Actions" defaultOpen />)
      expect(html).toContain('aria-haspopup="menu"')
      expect(html).toContain('aria-expanded')
      expect(html).not.toContain('role="menu"')
      expect(spy).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
      spy.mockRestore()
    }
  })
})
