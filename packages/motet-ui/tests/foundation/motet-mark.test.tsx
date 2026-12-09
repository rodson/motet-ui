import { render } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { MotetMark } from '@/components/foundation/motet-mark'

describe('MotetMark', () => {
  it('renders a decorative 24px square svg by default', () => {
    const { container } = render(<MotetMark />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('width', '24')
    expect(svg).toHaveAttribute('height', '24')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
    expect(svg).not.toHaveAttribute('role')
    const [, , w, h] = svg.getAttribute('viewBox')!.split(' ').map(Number)
    expect(w).toBe(h)
  })

  it('draws four folded ribbon panels: two pillars and two turned folds', () => {
    const { container } = render(<MotetMark />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('viewBox', '0 0 32 32')
    const panels = [...svg.querySelectorAll('path')]
    expect(panels.map((panel) => panel.getAttribute('d'))).toEqual([
      'M4 27V9.2L10 5V27Z',
      'M10 5L16 13.5V23L10 14.5Z',
      'M16 13.5L22 5V14.5L16 23Z',
      'M22 5L28 9.2V27H22Z',
    ])
  })

  it('draws the pillars at full ink and the folds at two shades of the same colour', () => {
    const { container } = render(<MotetMark />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('fill', 'currentColor')
    for (const panel of svg.querySelectorAll('path')) {
      expect(panel).not.toHaveAttribute('stroke')
    }
    expect([...svg.querySelectorAll('path')].map((panel) => panel.getAttribute('fill-opacity'))).toEqual([
      null,
      '0.36',
      '0.68',
      null,
    ])
  })

  it('becomes a labelled image when given a title', async () => {
    const { container, getByRole } = render(<MotetMark title="Motet" />)
    const img = getByRole('img', { name: 'Motet' })
    expect(img).not.toHaveAttribute('aria-hidden')
    expect(img.querySelector('title')).toHaveTextContent('Motet')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('applies size, className and extra svg props on the root, and forwards the ref', () => {
    const ref = createRef<SVGSVGElement>()
    const { container } = render(
      <MotetMark ref={ref} size={40} className="custom-x" data-testid="mark" />,
    )
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('width', '40')
    expect(svg).toHaveAttribute('height', '40')
    expect(svg).toHaveClass('custom-x')
    expect(svg).toHaveAttribute('data-testid', 'mark')
    expect(ref.current).toBe(svg)
  })
})
