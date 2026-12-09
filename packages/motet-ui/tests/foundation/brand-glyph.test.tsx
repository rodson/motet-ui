import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BrandGlyph } from '@/components/foundation/brand-glyph'

describe('BrandGlyph', () => {
  it('renders a decorative 20px svg by default', () => {
    const { container } = render(<BrandGlyph />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('width', '20')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24')
  })

  it('keeps the original shape', () => {
    const { container } = render(<BrandGlyph />)
    expect(container.querySelectorAll('circle')).toHaveLength(2)
    expect(container.querySelector('path')).toHaveAttribute('d', 'M6.5 17.5L17.5 6.5')
  })

  it('applies size, className and spinning on the root', () => {
    const { container } = render(<BrandGlyph size={32} className="custom-x" spinning />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('width', '32')
    expect(svg.classList.contains('custom-x')).toBe(true)
    expect(svg.classList.contains('animate-spin')).toBe(true)
  })
})
