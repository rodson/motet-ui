import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Skeleton } from '@/components/foundation/skeleton'

const boxes = (container: HTMLElement) => container.querySelectorAll('.motet-animate-fade-in')

describe('Skeleton', () => {
  it('renders the three variants and lines', () => {
    const { container, rerender } = render(<Skeleton data-testid="root" />)
    const root = screen.getByTestId('root')
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root.className).toContain('bg-[var(--mt-bg-elevated)]')
    expect(root.className).toContain('rounded-[3px]')
    expect(boxes(container)).toHaveLength(1)

    rerender(<Skeleton data-testid="root" variant="rect" />)
    expect(root.className).toContain('rounded-lg')
    expect(boxes(container)).toHaveLength(1)

    rerender(<Skeleton data-testid="root" variant="circle" />)
    expect(root.className).toContain('rounded-full')
    expect(boxes(container)).toHaveLength(1)

    rerender(<Skeleton data-testid="root" lines={3} />)
    expect(root.className).toContain('flex-col')
    expect(boxes(container)).toHaveLength(3)
    const threeRowsHtml = container.innerHTML
    for (const box of boxes(container)) {
      expect(box.className).toContain('bg-[var(--mt-bg-elevated)]')
    }

    // lines only draws text rows; a shape stays a single box.
    rerender(<Skeleton data-testid="root" variant="rect" lines={4} />)
    expect(boxes(container)).toHaveLength(1)

    // A non-finite count cannot blow up the row list.
    rerender(<Skeleton data-testid="root" lines={Infinity} />)
    expect(boxes(container)).toHaveLength(1)

    // In-range counts keep their DOM; an oversized count draws the same 20 rows.
    rerender(<Skeleton data-testid="root" lines={20} />)
    expect(boxes(container)).toHaveLength(20)
    expect(boxes(container)[19].className).toContain('w-4/5')
    const cappedHtml = container.innerHTML

    rerender(<Skeleton data-testid="root" lines={1000} />)
    expect(boxes(container)).toHaveLength(20)
    expect(container.innerHTML).toBe(cappedHtml)

    rerender(<Skeleton data-testid="root" lines={1e6} />)
    expect(boxes(container)).toHaveLength(20)
    expect(container.innerHTML).toBe(cappedHtml)

    rerender(<Skeleton data-testid="root" lines={3} />)
    expect(boxes(container)).toHaveLength(3)
    expect(container.innerHTML).toBe(threeRowsHtml)
  })

  it('applies host width height and className', () => {
    const { container } = render(
      <Skeleton
        data-testid="root"
        width={120}
        height={24}
        className="custom-x"
        style={{ opacity: '0.5' }}
      />,
    )
    const root = screen.getByTestId('root')
    expect(root).toHaveClass('custom-x')
    expect(root.style.width).toBe('120px')
    expect(root.style.height).toBe('24px')
    expect(root.style.opacity).toBe('0.5')
    expect(boxes(container)).toHaveLength(1)

    const stringBox = render(
      <Skeleton data-testid="lines" lines={2} width="50%" height="1rem" className="custom-y" />,
    )
    expect(screen.getByTestId('lines')).toHaveClass('custom-y')
    expect(screen.getByTestId('lines').style.width).toBe('50%')
    expect(boxes(stringBox.container)).toHaveLength(2)
    for (const box of boxes(stringBox.container)) {
      expect((box as HTMLElement).style.height).toBe('1rem')
    }
  })

  it('is decorative and has no timers', () => {
    const timeout = vi.spyOn(globalThis, 'setTimeout')
    const interval = vi.spyOn(globalThis, 'setInterval')
    try {
      for (const variant of ['text', 'rect', 'circle'] as const) {
        const { container, unmount } = render(<Skeleton variant={variant} lines={3} />)
        const root = container.firstElementChild!
        expect(root).toHaveAttribute('aria-hidden', 'true')
        expect(root).not.toHaveAttribute('role')
        expect(root).not.toHaveAttribute('tabindex')
        expect(container.querySelector('img')).toBeNull()
        expect(container.querySelector('[src]')).toBeNull()
        unmount()
      }
      expect(timeout).not.toHaveBeenCalled()
      expect(interval).not.toHaveBeenCalled()
    } finally {
      timeout.mockRestore()
      interval.mockRestore()
    }
  })

  it('renders on the server without window', () => {
    const spy = vi.spyOn(document, 'querySelector')
    vi.stubGlobal('window', undefined)
    try {
      const html = renderToString(<Skeleton lines={3} width={120} height={12} />)
      expect(html).toContain('aria-hidden="true"')
      expect(html.match(/motet-animate-fade-in/g)).toHaveLength(3)
      expect(html).toContain('width:120px')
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
          <h1>Loading</h1>
          <Skeleton lines={2} />
          <Skeleton variant="circle" />
        </main>
      </div>,
    )
    expect(await axe(container, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })
})
