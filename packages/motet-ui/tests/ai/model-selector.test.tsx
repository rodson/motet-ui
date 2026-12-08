import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_MODELS, ModelSelector, type AIModelOption } from '@/components/ai/model-selector'

const models: AIModelOption[] = [
  { id: 'a', name: 'Alpha', description: 'First', tag: 'Fast', icon: 'fast' },
  { id: 'b', name: 'Beta', description: 'Second', icon: 'reasoning' },
  { id: 'c', name: 'Gamma', description: 'Third' },
]

describe('ModelSelector', () => {
  it('shows the selected model on a listbox-popup button', () => {
    render(<ModelSelector models={models} defaultValue="b" />)
    const trigger = screen.getByRole('button', { name: /Beta/ })
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens with Enter and moves the active option with arrows, Home and End', async () => {
    const user = userEvent.setup()
    render(<ModelSelector models={models} />)
    await user.tab()
    await user.keyboard('{Enter}')
    const list = await screen.findByRole('listbox')
    expect(screen.getByRole('button', { name: /Alpha/ })).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(list).toHaveFocus())
    const options = screen.getAllByRole('option')
    expect(list).toHaveAttribute('aria-activedescendant', options[0]!.id)
    await user.keyboard('{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', options[1]!.id)
    await user.keyboard('{End}')
    expect(list).toHaveAttribute('aria-activedescendant', options[2]!.id)
    await user.keyboard('{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', options[0]!.id)
    await user.keyboard('{ArrowUp}')
    expect(list).toHaveAttribute('aria-activedescendant', options[2]!.id)
    await user.keyboard('{Home}')
    expect(list).toHaveAttribute('aria-activedescendant', options[0]!.id)
  })

  it('opens on the selected option', async () => {
    const user = userEvent.setup()
    render(<ModelSelector models={models} defaultValue="c" />)
    await user.click(screen.getByRole('button', { name: /Gamma/ }))
    const list = await screen.findByRole('listbox')
    const options = screen.getAllByRole('option')
    expect(options[2]).toHaveAttribute('aria-selected', 'true')
    expect(list).toHaveAttribute('aria-activedescendant', options[2]!.id)
  })

  it('selects with Enter, fires onChange, closes and restores focus', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ModelSelector models={models} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await screen.findByRole('listbox')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('b')
    expect(screen.queryByRole('listbox')).toBeNull()
    const trigger = screen.getByRole('button', { name: /Beta/ })
    expect(trigger).toHaveFocus()
  })

  it('selects by click and supports controlled value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ModelSelector models={models} value="a" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await user.click(await screen.findByRole('option', { name: /Gamma/ }))
    expect(onChange).toHaveBeenCalledWith('c')
    // Controlled: the label stays until the parent updates the value.
    expect(screen.getByRole('button', { name: /Alpha/ })).toBeInTheDocument()
  })

  it('works inside a stateful parent', async () => {
    const user = userEvent.setup()
    function Parent() {
      const [value, setValue] = useState('a')
      return <ModelSelector models={models} value={value} onChange={setValue} />
    }
    render(<Parent />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await user.click(await screen.findByRole('option', { name: /Beta/ }))
    expect(screen.getByRole('button', { name: /Beta/ })).toBeInTheDocument()
  })

  it('composes a consumer onClick with the toggle', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<ModelSelector models={models} onClick={onClick} />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
  })

  it('does not toggle when the consumer onClick prevents default', async () => {
    const user = userEvent.setup()
    render(<ModelSelector models={models} onClick={(e) => e.preventDefault()} />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('closes on Escape (restoring focus) and on outside click', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <ModelSelector models={models} />
        <button type="button">elsewhere</button>
      </div>,
    )
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    await user.click(trigger)
    await screen.findByRole('listbox')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(trigger).toHaveFocus()
    await user.click(trigger)
    await screen.findByRole('listbox')
    await user.click(screen.getByRole('button', { name: 'elsewhere' }))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('renders the menu through a Motet portal in the body', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <div className="motet" data-mt-theme="light">
        <ModelSelector models={models} />
      </div>,
    )
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    const list = await screen.findByRole('listbox')
    expect(container.contains(list)).toBe(false)
    const portal = list.closest('[data-motet-portal]')
    expect(portal).toHaveClass('motet')
    expect(portal).toHaveAttribute('data-mt-theme', 'light')
  })

  it('defaults to neutral example models', () => {
    expect(DEFAULT_MODELS.length).toBeGreaterThan(0)
    expect(JSON.stringify(DEFAULT_MODELS)).not.toMatch(
      /aether|grok|openai|chatgpt|claude|gemini|omni|o3|inspired/i,
    )
  })

  it('has no a11y violations (closed and open)', async () => {
    const user = userEvent.setup()
    const { container, baseElement } = render(<ModelSelector models={models} />)
    expect(await axe(container)).toHaveNoViolations()
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await screen.findByRole('listbox')
    // `region` is a page-level rule; a floating menu is not page content.
    expect(await axe(baseElement, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })
})
