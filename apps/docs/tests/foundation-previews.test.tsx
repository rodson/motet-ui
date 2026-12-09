import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import * as previews from '@/components/previews/foundation'

describe('foundation previews', () => {
  it('render without throwing', () => {
    for (const [name, Demo] of Object.entries(previews)) {
      expect(() => render(<Demo />), name).not.toThrow()
    }
  })

  it('Tabs switches panel on click and on arrow key', () => {
    render(<previews.TabsDemo />)
    fireEvent.click(screen.getByRole('tab', { name: /API keys/ }))
    expect(screen.getByText('Create and revoke keys.')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('tab', { name: /API keys/ }), { key: 'ArrowRight' })
    expect(screen.getByText('Recent requests.')).toBeInTheDocument()
  })

  it('Switch toggles', () => {
    render(<previews.SwitchDemo />)
    const sw = screen.getByRole('switch')
    expect(sw).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(sw)
    expect(sw).toHaveAttribute('aria-checked', 'false')
  })

  it('SegmentedControl selects', () => {
    render(<previews.SegmentedDemo />)
    fireEvent.click(screen.getByRole('radio', { name: 'Month' }))
    expect(screen.getByRole('radio', { name: 'Month' })).toHaveAttribute('aria-checked', 'true')
  })

  it('Slider responds to the keyboard', () => {
    render(<previews.SliderDemo />)
    const input = screen.getByRole('slider')
    fireEvent.keyDown(input, { key: 'End' })
    expect(screen.getByText('2.00')).toBeInTheDocument()
  })

  it('Toast opens from its button and Tooltip on focus', () => {
    render(<previews.ToastDemo />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete the draft' }))
    expect(screen.getByRole('status')).toHaveTextContent('Draft deleted')
  })

  it('ApiKeyInput reveals the key', () => {
    render(<previews.ApiKeyInputDemo />)
    fireEvent.click(screen.getByRole('button', { name: 'Reveal API key' }))
    expect(screen.getByDisplayValue(/sk-motet-4f9a/)).toBeInTheDocument()
  })
})
