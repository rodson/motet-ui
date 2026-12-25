import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Avatar } from '@/components/foundation/avatar'
import { Avatar as BarrelAvatar } from '@/foundation'

describe('Avatar', () => {
  it('renders initials from name with role img and aria-label', () => {
    const ref = createRef<HTMLDivElement>()
    const { rerender, container } = render(
      <Avatar ref={ref} name="Ada Lovelace" data-testid="root" className="custom-x" />,
    )
    const root = screen.getByTestId('root')
    expect(ref.current).toBe(root)
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBe(root)
    expect(root).not.toHaveAttribute('aria-hidden')
    expect(root.textContent).toBe('AL')
    expect(root).not.toHaveTextContent('Ada Lovelace')
    expect(root).toHaveClass('custom-x')
    expect(root.className).toContain('border-[var(--mt-border-default)]')
    expect(root.className).toContain('bg-[var(--mt-bg-surface)]')
    expect(root.className).toContain('text-[var(--mt-text-primary)]')
    expect(container.querySelector('img')).toBeNull()

    // Initials stay short and bounded.
    rerender(<Avatar name="rodson" data-testid="root" />)
    expect(root.textContent).toBe('R')
    rerender(<Avatar name="Ada Lovelace Byron" data-testid="root" />)
    expect(root.textContent).toBe('AL')
  })

  it('label overrides the accessible name', () => {
    const { rerender, container } = render(
      <Avatar name="Ada Lovelace" label="Assistant" data-testid="root" />,
    )
    const root = screen.getByTestId('root')
    expect(screen.getByRole('img', { name: 'Assistant' })).toBe(root)
    expect(screen.queryByRole('img', { name: 'Ada Lovelace' })).toBeNull()
    expect(root.textContent).toBe('AL')

    // A label also names an icon avatar; the icon stays decorative inside it.
    rerender(
      <Avatar
        label="Assistant"
        icon={<svg data-testid="icon" />}
        data-testid="root"
      />,
    )
    expect(screen.getByRole('img', { name: 'Assistant' })).toBe(root)
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('img')).toBeNull()
  })

  it('icon-only avatar is aria-hidden decorative', () => {
    const { container } = render(
      <Avatar icon={<svg data-testid="icon" />} data-testid="root" />,
    )
    const root = screen.getByTestId('root')
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).not.toHaveAttribute('role')
    expect(root).not.toHaveAttribute('aria-label')
    expect(root).not.toHaveAttribute('tabindex')
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('[src]')).toBeNull()
  })

  it('renders the three sizes without img or remote URL', () => {
    const classes: string[] = []
    for (const size of ['sm', 'md', 'lg'] as const) {
      const { container, unmount } = render(
        <Avatar size={size} name="Ada Lovelace" icon={<svg />} label="Assistant" />,
      )
      const root = container.firstElementChild as HTMLElement
      classes.push(root.className)
      expect(container.querySelector('img')).toBeNull()
      expect(container.querySelector('[src]')).toBeNull()
      expect(container.querySelector('[href]')).toBeNull()
      expect(container.innerHTML).not.toContain('http')
      expect(container.innerHTML).not.toContain('url(')
      expect(screen.getByRole('img', { name: 'Assistant' })).toBe(root)
      unmount()
    }
    expect(new Set(classes).size).toBe(3)
    // The default/middle size matches ChatMessage's 28px avatar slot.
    expect(classes[1]).toContain('h-7 w-7')
    const { container } = render(<Avatar name="Ada Lovelace" />)
    expect((container.firstElementChild as HTMLElement).className).toContain('h-7 w-7')
    expect(BarrelAvatar).toBe(Avatar)
  })

  it('renders on the server without window', () => {
    const spy = vi.spyOn(document, 'querySelector')
    vi.stubGlobal('window', undefined)
    try {
      const html = renderToString(
        <Avatar name="Ada Lovelace" label="Assistant" size="lg" className="custom-x" />,
      )
      expect(html).toContain('role="img"')
      expect(html).toContain('aria-label="Assistant"')
      expect(html).toContain('AL')
      expect(html).toContain('custom-x')
      expect(html).not.toContain('<img')
      expect(html).not.toContain('http')
      expect(spy).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
      spy.mockRestore()
    }
  })

  it('axe clean', async () => {
    const { container } = render(
      <div className="motet">
        <main>
          <h1>People</h1>
          <Avatar name="Ada Lovelace" />
          <Avatar name="Grace Hopper" label="Assistant" />
          <Avatar icon={<svg />} />
        </main>
      </div>,
    )
    expect(await axe(container, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })
})
