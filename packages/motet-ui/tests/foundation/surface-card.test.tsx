import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SurfaceCard } from '@/components/foundation/surface-card'

describe('SurfaceCard', () => {
  it('renders children, merges className, forwards ref', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <SurfaceCard ref={ref} className="extra" data-testid="c">
        hello
      </SurfaceCard>,
    )
    const el = screen.getByTestId('c')
    expect(el).toBe(ref.current)
    expect(el).toHaveTextContent('hello')
    expect(el.classList.contains('extra')).toBe(true)
  })
  it('uses the elevated background when elevated', () => {
    render(
      <SurfaceCard elevated data-testid="c">
        x
      </SurfaceCard>,
    )
    expect(screen.getByTestId('c').className).toContain('bg-[var(--mt-bg-elevated)]')
  })
  it('adds interactive styles and handles clicks', () => {
    const onClick = vi.fn()
    render(
      <SurfaceCard interactive onClick={onClick} data-testid="c">
        x
      </SurfaceCard>,
    )
    expect(screen.getByTestId('c').className).toContain('cursor-pointer')
    fireEvent.click(screen.getByTestId('c'))
    expect(onClick).toHaveBeenCalledOnce()
  })
  it('is not interactive by default', () => {
    render(<SurfaceCard data-testid="c">x</SurfaceCard>)
    expect(screen.getByTestId('c').className).not.toContain('cursor-pointer')
  })
})
