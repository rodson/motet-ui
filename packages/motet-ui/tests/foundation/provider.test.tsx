import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MotetProvider } from '@/components/foundation/provider'

describe('MotetProvider', () => {
  it('renders .motet with obsidian theme by default', () => {
    render(<MotetProvider data-testid="p">x</MotetProvider>)
    const el = screen.getByTestId('p')
    expect(el.classList.contains('motet')).toBe(true)
    expect(el).toHaveAttribute('data-mt-theme', 'obsidian')
  })
  it('accepts theme, className and div props', () => {
    render(
      <MotetProvider theme="paper" className="extra" id="root">
        x
      </MotetProvider>,
    )
    const el = screen.getByText('x')
    expect(el).toHaveAttribute('data-mt-theme', 'paper')
    expect(el.className).toBe('motet extra')
    expect(el.id).toBe('root')
  })
  it('renders on the server', () => {
    expect(renderToString(<MotetProvider>y</MotetProvider>)).toContain('data-mt-theme="obsidian"')
  })
})
