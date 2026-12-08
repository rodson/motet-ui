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

  it('draws three concentric arcs inside a ring, in currentColor at stroke 1.75', () => {
    const { container } = render(<MotetMark />)
    const svg = container.querySelector('svg')!
    const ring = svg.querySelectorAll('circle')
    const arcs = svg.querySelectorAll('path')
    expect(ring).toHaveLength(1)
    expect(arcs).toHaveLength(3)

    const [, , size] = svg.getAttribute('viewBox')!.split(' ').map(Number)
    const center = size / 2
    expect(ring[0]).toHaveAttribute('cx', String(center))
    expect(ring[0]).toHaveAttribute('cy', String(center))
    const ringRadius = Number(ring[0].getAttribute('r'))

    // Every arc is a single SVG arc command with its own radius, all smaller than the ring.
    const radii = [...arcs].map((arc) => {
      const match = /^M[\d.]+ [\d.]+A([\d.]+) ([\d.]+) 0 1 1 [\d.]+ [\d.]+$/.exec(arc.getAttribute('d')!)
      expect(match).not.toBeNull()
      expect(match![1]).toBe(match![2])
      return Number(match![1])
    })
    expect(new Set(radii).size).toBe(3)
    for (const r of radii) expect(r).toBeLessThan(ringRadius)

    for (const shape of [...ring, ...arcs]) {
      expect(shape).toHaveAttribute('stroke', 'currentColor')
      expect(shape).toHaveAttribute('stroke-width', '1.75')
    }
    expect(svg).toHaveAttribute('fill', 'none')
  })

  it('keeps every arc concentric with the ring', () => {
    const { container } = render(<MotetMark />)
    const svg = container.querySelector('svg')!
    const [, , size] = svg.getAttribute('viewBox')!.split(' ').map(Number)
    const center = size / 2
    for (const arc of svg.querySelectorAll('path')) {
      const [, x1, y1, r, , x2, y2] = /^M([\d.]+) ([\d.]+)A([\d.]+) ([\d.]+) 0 1 1 ([\d.]+) ([\d.]+)$/
        .exec(arc.getAttribute('d')!)!
        .map(Number)
      expect(Math.hypot(x1 - center, y1 - center)).toBeCloseTo(r, 1)
      expect(Math.hypot(x2 - center, y2 - center)).toBeCloseTo(r, 1)
    }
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
