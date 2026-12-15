import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ComponentProps } from 'react'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_MODELS, ModelSelector, type AIModelOption } from '@/components/ai/model-selector'

const models: AIModelOption[] = [
  { id: 'a', name: 'Alpha' },
  { id: 'b', name: 'Beta' },
  { id: 'c', name: 'Gamma' },
]

const gated: AIModelOption[] = [models[0]!, { ...models[1]!, disabled: true }, models[2]!]

function options(): HTMLOptionElement[] {
  return screen.getAllByRole('option') as HTMLOptionElement[]
}

afterEach(() => vi.restoreAllMocks())

describe('ModelSelector', () => {
  it('uses a native select and skips disabled models', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ModelSelector models={gated} onChange={onChange} />)

    const select = screen.getByRole('combobox')
    expect(select.tagName).toBe('SELECT')
    expect(select).toHaveAccessibleName('Select model')
    expect(screen.queryByRole('listbox')).toBeNull()

    expect(options().map((option) => option.value)).toEqual(['a', 'b', 'c'])
    expect(options()[1]).toBeDisabled()

    await user.selectOptions(select, 'c')
    expect(onChange).toHaveBeenCalledWith('c')
  })

  it('supports defaultValue and controlled value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    // Uncontrolled: defaultValue picks the option and the select keeps it.
    const { unmount } = render(<ModelSelector models={models} defaultValue="b" />)
    expect(screen.getByRole('combobox')).toHaveValue('b')
    await user.selectOptions(screen.getByRole('combobox'), 'c')
    expect(screen.getByRole('combobox')).toHaveValue('c')
    unmount()

    // Controlled: the value prop wins until the parent updates it.
    render(<ModelSelector models={models} value="a" onChange={onChange} />)
    const select = screen.getByRole('combobox')
    expect(select).toHaveValue('a')
    await user.selectOptions(select, 'c')
    expect(onChange).toHaveBeenCalledWith('c')
    expect(select).toHaveValue('a')
  })

  it('keeps focus-visible styling with tokens', () => {
    render(<ModelSelector models={models} />)
    const select = screen.getByRole('combobox')
    const tokens = select.className.split(/\s+/)

    expect(select).toHaveClass('border-[var(--mt-border-default)]')
    expect(tokens).toContain('focus-visible:ring-2')
    expect(tokens).toContain('focus-visible:ring-[var(--mt-border-strong)]')
    expect(tokens).toContain('focus-visible:outline-none')
  })

  it('defaults to neutral example models', () => {
    expect(DEFAULT_MODELS.length).toBeGreaterThan(0)
    expect(JSON.stringify(DEFAULT_MODELS)).not.toMatch(
      /aether|grok|openai|chatgpt|claude|gemini|omni|o3|inspired/i,
    )

    render(<ModelSelector />)
    expect(options().map((option) => option.value)).toEqual(DEFAULT_MODELS.map((model) => model.id))
  })

  it('lets the host override the accessible name', () => {
    render(<ModelSelector models={models} aria-label="Model" />)
    expect(screen.getByRole('combobox')).toHaveAccessibleName('Model')
  })

  it('leaves the name to a host label when one is wired up', () => {
    const { unmount } = render(
      <>
        <label htmlFor="model">Chat model</label>
        <ModelSelector id="model" models={models} />
      </>,
    )
    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-label')
    expect(screen.getByRole('combobox')).toHaveAccessibleName('Chat model')
    unmount()

    render(
      <>
        <span id="model-caption">Answer model</span>
        <ModelSelector aria-labelledby="model-caption" models={models} />
      </>,
    )
    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-label')
    expect(screen.getByRole('combobox')).toHaveAccessibleName('Answer model')
  })

  it('submits the picked id under its name', async () => {
    const user = userEvent.setup()
    render(
      <form aria-label="Settings">
        <ModelSelector name="model" models={models} />
      </form>,
    )
    const select = screen.getByRole('combobox')
    expect(select).toHaveAttribute('name', 'model')

    await user.selectOptions(select, 'b')
    expect(new FormData(screen.getByRole<HTMLFormElement>('form')).get('model')).toBe('b')
  })

  it('reports the picked id and merges className', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ModelSelector models={models} className="max-w-[200px]" onChange={onChange} />)

    expect(screen.getByRole('combobox')).toHaveClass('max-w-[200px]')
    await user.selectOptions(screen.getByRole('combobox'), 'b')
    expect(onChange).toHaveBeenLastCalledWith('b')
  })

  it('works inside a stateful parent', async () => {
    const user = userEvent.setup()
    function Parent(props: Partial<ComponentProps<typeof ModelSelector>>) {
      const [value, setValue] = useState('a')
      return <ModelSelector models={models} value={value} onChange={setValue} {...props} />
    }
    render(<Parent />)
    expect(screen.getByRole('combobox')).toHaveValue('a')
    await user.selectOptions(screen.getByRole('combobox'), 'b')
    expect(screen.getByRole('combobox')).toHaveValue('b')
  })

  it('ignores the legacy layout props without leaking them to the DOM', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ModelSelector models={models} compact align="right" itemLayout="name-only" />)
    const select = screen.getByRole('combobox')

    expect(select).not.toHaveAttribute('compact')
    expect(select).not.toHaveAttribute('align')
    expect(select).not.toHaveAttribute('itemlayout')
    expect(error).not.toHaveBeenCalled()
  })

  it('has no a11y violations with disabled options', async () => {
    const { container } = render(<ModelSelector models={gated} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
