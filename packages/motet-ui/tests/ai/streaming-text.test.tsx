import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StreamingText } from '@/components/ai/streaming-text'

describe('StreamingText', () => {
  it('shows the cursor only while streaming', () => {
    const { container, rerender } = render(<StreamingText text="Hello" streaming />)
    const cursor = container.querySelector('.motet-streaming-cursor')
    expect(cursor).toBeInTheDocument()
    expect(cursor).toHaveAttribute('aria-hidden', 'true')
    rerender(<StreamingText text="Hello" />)
    expect(container.querySelector('.motet-streaming-cursor')).toBeNull()
    expect(container).toHaveTextContent('Hello')
  })

  it('merges className and rest props on the root', () => {
    const { container } = render(<StreamingText text="x" className="extra" data-testid="t" />)
    expect(container.firstElementChild).toHaveClass('extra')
    expect(container.firstElementChild).toHaveAttribute('data-testid', 't')
  })
})
