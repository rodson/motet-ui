import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

function token(element: HTMLElement, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim()
}

describe('motet tokens', () => {
  it('exposes the obsidian palette by default', () => {
    render(<div className="motet" data-testid="root" />)

    const root = screen.getByTestId('root')
    expect(token(root, '--mt-bg-canvas')).toBe('#09090b')
    expect(token(root, '--mt-bg-surface')).toBe('#121215')
    expect(token(root, '--mt-text-primary')).toBe('#f5f5f7')
    expect(token(root, '--mt-accent-solid')).toBe('#ffffff')
  })

  it('switches to the paper palette via data-mt-theme', () => {
    render(<div className="motet" data-mt-theme="paper" data-testid="root" />)

    const root = screen.getByTestId('root')
    expect(token(root, '--mt-bg-canvas')).toBe('#ffffff')
    expect(token(root, '--mt-bg-surface')).toBe('#ffffff')
    expect(token(root, '--mt-text-primary')).toBe('#0d0d0d')
    expect(token(root, '--mt-accent-solid')).toBe('#0d0d0d')
  })

  it('applies the base layer inside the root', () => {
    render(
      <div className="motet" data-testid="root">
        <p data-testid="child">text</p>
      </div>,
    )

    expect(getComputedStyle(screen.getByTestId('root')).backgroundColor).toBe('rgb(9, 9, 11)')
    expect(getComputedStyle(screen.getByTestId('root')).color).toBe('rgb(245, 245, 247)')
    expect(getComputedStyle(screen.getByTestId('child')).boxSizing).toBe('border-box')
  })

  it('does not reach elements outside the root', () => {
    render(<div data-testid="outside" />)

    expect(token(screen.getByTestId('outside'), '--mt-bg-canvas')).toBe('')
  })
})
