import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_MODELS, ModelSelector, type AIModelOption } from '@/components/ai/model-selector'

const models: AIModelOption[] = [
  { id: 'a', name: 'Alpha', description: 'First', tag: 'Fast', icon: 'fast' },
  { id: 'b', name: 'Beta', description: 'Second', icon: 'reasoning' },
  { id: 'c', name: 'Gamma', description: 'Third' },
]

// jsdom has no layout and no scrollIntoView; stub it for the scroll tests.
afterEach(() => {
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView
})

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

  it('ignores disabled options by click and keyboard', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const gated: AIModelOption[] = [{ ...models[0]!, disabled: true }, models[1]!, models[2]!]
    render(<ModelSelector models={gated} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveAttribute('aria-disabled', 'true')
    await user.click(options[0]!)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    // Active starts on the first enabled option and arrows skip disabled ones.
    const list = screen.getByRole('listbox')
    expect(list).toHaveAttribute('aria-activedescendant', options[1]!.id)
    await user.keyboard('{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', options[2]!.id)
    await user.keyboard('{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', options[1]!.id)
    await user.keyboard('{Home}{ArrowUp}')
    expect(list).toHaveAttribute('aria-activedescendant', options[2]!.id)
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledWith('c')
  })

  it('counts only enabled models as available', async () => {
    const user = userEvent.setup()
    const gated: AIModelOption[] = [models[0]!, { ...models[1]!, disabled: true }, models[2]!]
    render(<ModelSelector models={gated} />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    expect(screen.getByText('2 available')).toBeInTheDocument()
  })

  it('keeps a long list scrollable and scrolls the active option into view', async () => {
    const user = userEvent.setup()
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    const many: AIModelOption[] = Array.from({ length: 8 }, (_, n) => ({ id: `m${n}`, name: `Model ${n}` }))
    render(<ModelSelector models={many} />)
    await user.click(screen.getByRole('button', { name: /Model 0/ }))
    const list = await screen.findByRole('listbox')
    expect(list).toHaveClass('overflow-y-auto')
    await user.keyboard('{End}')
    const options = screen.getAllByRole('option')
    expect(list).toHaveAttribute('aria-activedescendant', options[7]!.id)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('renders only names in the name-only layout, keeping the count and check', async () => {
    const user = userEvent.setup()
    render(<ModelSelector models={models} defaultValue="b" itemLayout="name-only" />)
    await user.click(screen.getByRole('button', { name: /Beta/ }))
    const options = screen.getAllByRole('option')

    expect(screen.getByText('3 available')).toBeInTheDocument()
    expect(options).toHaveLength(3)
    expect(options[0]).toHaveTextContent('Alpha')
    expect(options[1]).toHaveTextContent('Beta')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByText('First')).toBeNull()
    expect(screen.queryByText('Fast')).toBeNull()
    expect(options[0]!.querySelector('svg')).toBeNull()
  })

  it('keeps disabled and keyboard behavior in the name-only layout', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const gated: AIModelOption[] = [{ ...models[0]!, disabled: true }, models[1]!, models[2]!]
    render(<ModelSelector models={gated} itemLayout="name-only" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveAttribute('aria-disabled', 'true')
    await user.click(options[0]!)
    expect(onChange).not.toHaveBeenCalled()
    await user.keyboard('{End}{Enter}')
    expect(onChange).toHaveBeenCalledWith('c')
  })

  it('scrolls once on open and once per active change without losing focus', async () => {
    const user = userEvent.setup()
    const scrolled: string[] = []
    const scrollIntoView = vi.fn(function (this: HTMLElement) {
      scrolled.push(this.id)
    })
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    const many: AIModelOption[] = Array.from({ length: 8 }, (_, n) => ({ id: `m${n}`, name: `Model ${n}` }))
    render(<ModelSelector models={many} />)
    await user.click(screen.getByRole('button', { name: /Model 0/ }))
    const list = await screen.findByRole('listbox')
    await waitFor(() => expect(list).toHaveFocus())
    const options = screen.getAllByRole('option')
    expect(scrollIntoView).toHaveBeenCalledTimes(1)

    await user.keyboard('{ArrowDown}')
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', options[3]!.id)
    expect(list).toHaveFocus()
    expect(scrollIntoView).toHaveBeenCalledTimes(4)
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest' })
    expect(scrolled).toEqual([options[0]!.id, options[1]!.id, options[2]!.id, options[3]!.id])
  })

  it('scrolls the selected option into view when the menu opens', async () => {
    const user = userEvent.setup()
    const scrolled: string[] = []
    const scrollIntoView = vi.fn(function (this: HTMLElement) {
      scrolled.push(this.id)
    })
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    const many: AIModelOption[] = Array.from({ length: 8 }, (_, n) => ({ id: `m${n}`, name: `Model ${n}` }))
    render(<ModelSelector models={many} defaultValue="m7" />)
    await user.click(screen.getByRole('button', { name: /Model 7/ }))
    await screen.findByRole('listbox')
    const options = screen.getAllByRole('option')
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    expect(scrolled).toEqual([options[7]!.id])
  })

  it('disables the trigger when no option can be chosen', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const gated: AIModelOption[] = models.map((model) => ({ ...model, disabled: true }))
    render(<ModelSelector models={gated} onChange={onChange} />)
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    expect(trigger).toBeDisabled()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.click(trigger)
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('keeps a single enabled option selectable', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const gated: AIModelOption[] = [
      { ...models[0]!, disabled: true },
      models[1]!,
      { ...models[2]!, disabled: true },
    ]
    render(<ModelSelector models={gated} onChange={onChange} />)
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    expect(trigger).toBeEnabled()
    await user.click(trigger)
    await screen.findByRole('listbox')
    await user.click(screen.getByRole('option', { name: /Beta/ }))
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('closes an open menu when disabled turns on', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const picker = (disabled: boolean) => (
      <ModelSelector models={models} defaultValue="a" disabled={disabled} onChange={onChange} />
    )
    const { rerender } = render(picker(false))
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    await user.click(trigger)
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    rerender(picker(true))
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(trigger).toBeDisabled()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard('{Enter}')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('closes an open menu when the options all become disabled, and recovers', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const gated: AIModelOption[] = models.map((model) => ({ ...model, disabled: true }))
    const picker = (options: AIModelOption[]) => (
      <ModelSelector models={options} defaultValue="a" onChange={onChange} />
    )
    const { rerender } = render(picker(models))
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    await user.click(trigger)
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    rerender(picker(gated))
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(trigger).toBeDisabled()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard('{Enter}')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()

    rerender(picker(models))
    expect(trigger).toBeEnabled()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('renders menuFooter outside the listbox only while open', async () => {
    const user = userEvent.setup()
    render(
      <ModelSelector
        models={models}
        defaultValue="a"
        menuFooter={<button type="button">Adjust effort</button>}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Adjust effort' })).toBeNull()
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    const list = await screen.findByRole('listbox')
    const footerButton = screen.getByRole('button', { name: 'Adjust effort' })
    expect(footerButton).toBeVisible()
    expect(list.contains(footerButton)).toBe(false)
  })

  it('keeps the menu open and selection unchanged when a menuFooter control is clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ModelSelector
        models={models}
        defaultValue="a"
        onChange={onChange}
        menuFooter={<button type="button">Adjust effort</button>}
      />,
    )
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await screen.findByRole('listbox')
    await user.click(screen.getByRole('button', { name: 'Adjust effort' }))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Alpha/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('renders a multi-button menuFooter without adding listbox options', async () => {
    const user = userEvent.setup()
    const levels = ['low', 'medium', 'high', 'xhigh', 'max']
    render(
      <ModelSelector
        models={models}
        defaultValue="a"
        itemLayout="name-only"
        menuFooter={levels.map((level) => <button key={level} type="button">{level}</button>)}
      />,
    )
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await screen.findByRole('listbox')
    expect(screen.getAllByRole('option')).toHaveLength(models.length)
    for (const level of levels) {
      expect(screen.getByRole('button', { name: level })).toBeInTheDocument()
    }
  })

  it('lets Tab move from the listbox into menuFooter and Shift+Tab back', async () => {
    const user = userEvent.setup()
    render(
      <ModelSelector
        models={models}
        defaultValue="a"
        menuFooter={<button type="button">Adjust effort</button>}
      />,
    )
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    await user.click(trigger)
    const list = await screen.findByRole('listbox')
    await waitFor(() => expect(list).toHaveFocus())

    await user.tab()
    const footerButton = screen.getByRole('button', { name: 'Adjust effort' })
    expect(footerButton).toHaveFocus()
    expect(list).toBeInTheDocument()

    await user.tab({ shift: true })
    expect(list).toHaveFocus()
  })

  it('closes the menu when Tab leaves the last menuFooter control', async () => {
    const user = userEvent.setup()
    render(
      <ModelSelector
        models={models}
        defaultValue="a"
        menuFooter={[
          <button key="a" type="button">First</button>,
          <button key="b" type="button">Last</button>,
        ]}
      />,
    )
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    await user.click(trigger)
    await screen.findByRole('listbox')
    await user.tab()
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
    await user.tab()
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('closes on Escape from menuFooter', async () => {
    const user = userEvent.setup()
    render(
      <ModelSelector
        models={models}
        defaultValue="a"
        menuFooter={<button type="button">Adjust effort</button>}
      />,
    )
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    await user.click(trigger)
    await screen.findByRole('listbox')
    await user.tab()
    expect(screen.getByRole('button', { name: 'Adjust effort' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('has no a11y violations with menuFooter open', async () => {
    const user = userEvent.setup()
    const { baseElement } = render(
      <ModelSelector
        models={models}
        defaultValue="a"
        menuFooter={<button type="button">Adjust effort</button>}
      />,
    )
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await screen.findByRole('listbox')
    expect(await axe(baseElement, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })

  it('has no a11y violations with disabled options', async () => {
    const user = userEvent.setup()
    const gated: AIModelOption[] = [models[0]!, { ...models[1]!, disabled: true }, models[2]!]
    const { container, baseElement } = render(<ModelSelector models={gated} />)
    expect(await axe(container)).toHaveNoViolations()
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await screen.findByRole('listbox')
    expect(await axe(baseElement, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })
})
