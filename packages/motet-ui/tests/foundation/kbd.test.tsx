import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Kbd } from '@/components/foundation/kbd'

describe('Kbd', () => {
  it('renders a kbd element with children', () => {
    render(<Kbd>⌘K</Kbd>)
    expect(screen.getByText('⌘K').tagName).toBe('KBD')
  })
  it('merges className, spreads props and forwards ref', () => {
    const ref = createRef<HTMLElement>()
    render(
      <Kbd ref={ref} className="extra" data-testid="k">
        K
      </Kbd>,
    )
    expect(screen.getByTestId('k')).toBe(ref.current)
    expect(ref.current?.classList.contains('extra')).toBe(true)
  })
})
