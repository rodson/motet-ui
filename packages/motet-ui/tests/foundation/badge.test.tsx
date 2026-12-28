import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Badge } from '@/components/foundation/badge'

describe('Badge', () => {
  it('renders children with the default variant', () => {
    render(<Badge>New</Badge>)
    expect(screen.getByText('New').className).toContain('bg-[var(--mt-bg-subtle)]')
  })
  it.each(['solid', 'outline', 'success', 'warning', 'danger', 'reasoning'] as const)(
    'supports the %s variant',
    (variant) => {
      render(<Badge variant={variant}>{variant}</Badge>)
      expect(screen.getByText(variant)).toBeInTheDocument()
    },
  )
  it('merges className, spreads props and forwards ref', () => {
    const ref = createRef<HTMLSpanElement>()
    render(
      <Badge ref={ref} className="extra" data-testid="b">
        B
      </Badge>,
    )
    expect(ref.current).toBe(screen.getByTestId('b'))
    expect(ref.current?.classList.contains('extra')).toBe(true)
  })
  it('renders a hidden dot, with a ping layer only when pulsing', () => {
    const { container, rerender } = render(<Badge dot>Live</Badge>)
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
    expect(container.querySelector('.animate-ping')).toBeNull()
    rerender(
      <Badge dot pulse>
        Live
      </Badge>,
    )
    expect(container.querySelector('.animate-ping')).not.toBeNull()
  })
  it('keeps the label on one line', () => {
    render(<Badge dot variant="success">Connected</Badge>)
    expect(screen.getByText('Connected')).toHaveClass('whitespace-nowrap')
  })
  it('renders no dot by default', () => {
    const { container } = render(<Badge>x</Badge>)
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull()
  })
})
