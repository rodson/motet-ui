import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ComponentProps } from 'react'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PromptComposer, type ComposerModes } from '@/components/ai/prompt-composer'

const modes: ComposerModes = { think: false, web: false }

/** A host that owns the text and mode state, the way a demo would. */
function Harness({
  initialModes,
  ...props
}: Partial<ComponentProps<typeof PromptComposer>> & { initialModes?: ComposerModes }) {
  const [value, setValue] = useState(props.value ?? '')
  const [currentModes, setCurrentModes] = useState<ComposerModes | undefined>(initialModes)
  return (
    <PromptComposer
      value={value}
      onChange={setValue}
      onSubmit={() => {}}
      modes={currentModes}
      onModesChange={setCurrentModes}
      {...props}
    />
  )
}

afterEach(() => vi.restoreAllMocks())

describe('PromptComposer', () => {
  it('renders Think and Search only', async () => {
    const user = userEvent.setup()
    const onModesChange = vi.fn()
    render(<Harness modes={modes} onModesChange={onModesChange} />)

    expect(screen.queryByRole('button', { name: /deep search/i })).toBeNull()
    expect(screen.queryByText(/deep search/i)).toBeNull()

    const think = screen.getByRole('button', { name: 'Think' })
    const search = screen.getByRole('button', { name: 'Search' })
    expect(think).toHaveAttribute('aria-pressed', 'false')
    expect(search).toHaveAttribute('aria-pressed', 'false')

    await user.click(think)
    expect(onModesChange).toHaveBeenLastCalledWith({ think: true, web: false })
    await user.click(search)
    expect(onModesChange).toHaveBeenLastCalledWith({ think: false, web: true })
  })

  it('renders no chips when modes are omitted', () => {
    render(<PromptComposer value="" onChange={() => {}} onSubmit={() => {}} />)

    expect(screen.queryByRole('button', { name: 'Think' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Search' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
  })

  it('keeps send and stop buttons', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const onStop = vi.fn()
    const { rerender } = render(
      <PromptComposer value="hi" onChange={() => {}} onSubmit={onSubmit} onStop={onStop} />,
    )

    await user.click(screen.getByRole('button', { name: 'Send message' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Stop generating' })).toBeNull()

    rerender(
      <PromptComposer value="hi" isStreaming onChange={() => {}} onSubmit={onSubmit} onStop={onStop} />,
    )
    await user.click(screen.getByRole('button', { name: 'Stop generating' }))
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Send message' })).toBeNull()
  })

  it('keeps the toolbar slot', () => {
    const { container } = render(
      <Harness modes={modes} toolbar={<button type="button">Pick model</button>} />,
    )

    expect(screen.getByRole('button', { name: 'Pick model' })).toBeInTheDocument()
    // The toolbar rides in the bottom row, not in a popup.
    expect(container.querySelector('[aria-haspopup]')).toBeNull()
  })

  it('enter submits without shift', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Harness onSubmit={onSubmit} />)
    const box = screen.getByRole('textbox')

    await user.type(box, 'hello')
    await user.keyboard('{Shift>}{Enter}{/Shift}')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(box).toHaveValue('hello\n')

    await user.keyboard('world{Enter}')
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('uses a neutral default placeholder', () => {
    render(<Harness />)
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveAttribute('placeholder', 'Ask anything…')
  })

  it('does not submit empty text or while streaming', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const { rerender } = render(<PromptComposer value="" onChange={() => {}} onSubmit={onSubmit} />)

    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
    await user.type(screen.getByRole('textbox'), '{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()

    rerender(<PromptComposer value="text" isStreaming onChange={() => {}} onSubmit={onSubmit} />)
    await user.type(screen.getByRole('textbox'), '{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('does not submit while an IME composition is active', () => {
    const onSubmit = vi.fn()
    render(<Harness value="x" onSubmit={onSubmit} />)
    const box = screen.getByRole('textbox')
    box.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }),
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('auto-grows the textarea up to a cap', async () => {
    const user = userEvent.setup()
    const scrollHeight = vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get')
    scrollHeight.mockReturnValue(120)
    render(<Harness />)
    const box = screen.getByRole('textbox')

    await user.type(box, 'a')
    expect(box.style.height).toBe('120px')

    scrollHeight.mockReturnValue(600)
    await user.type(box, 'b')
    expect(box.style.height).toBe('180px')
  })

  it('has no a11y violations', async () => {
    const { container } = render(<Harness value="hello" modes={modes} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
