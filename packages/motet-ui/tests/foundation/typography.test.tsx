import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Typography } from '@/components/foundation/typography'

describe('Typography', () => {
  it.each([
    ['display', 'H1'],
    ['title', 'H2'],
    ['subtitle', 'H3'],
    ['body', 'P'],
    ['caption', 'SPAN'],
  ] as const)('%s defaults to <%s>', (variant, tag) => {
    render(<Typography variant={variant}>text</Typography>)
    expect(screen.getByText('text').tagName).toBe(tag)
  })
  it('defaults to body', () => {
    render(<Typography>text</Typography>)
    expect(screen.getByText('text').tagName).toBe('P')
  })
  it('honours `as` without changing styles', () => {
    render(
      <Typography variant="title" as="h1">
        t
      </Typography>,
    )
    const el = screen.getByText('t')
    expect(el.tagName).toBe('H1')
    expect(el.className).toContain('text-2xl')
  })
  it('merges className and forwards ref', () => {
    const ref = createRef<HTMLElement>()
    render(
      <Typography ref={ref} className="extra">
        t
      </Typography>,
    )
    expect(ref.current?.classList.contains('extra')).toBe(true)
  })
})
