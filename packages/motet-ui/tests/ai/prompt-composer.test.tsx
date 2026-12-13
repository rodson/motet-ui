import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PromptComposer, type ComposerModes } from '@/components/ai/prompt-composer'

const modes: ComposerModes = { deepSearch: false, think: false, web: false }

function Harness(props: Partial<React.ComponentProps<typeof PromptComposer>>) {
  const [value, setValue] = useState(props.value ?? '')
  return (
    <PromptComposer
      value={value}
      onChange={setValue}
      onSubmit={() => {}}
      modes={modes}
      onModesChange={() => {}}
      {...props}
    />
  )
}

afterEach(() => vi.restoreAllMocks())

describe('PromptComposer', () => {
  it('uses a neutral default placeholder', () => {
    render(<Harness />)
    expect(screen.getByPlaceholderText('Ask anything, or type / for commands…')).toBeInTheDocument()
  })

  it('submits on Enter and inserts a newline on Shift+Enter', async () => {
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

  it('does not submit empty text or while streaming', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const { rerender } = render(
      <PromptComposer value="" onChange={() => {}} onSubmit={onSubmit} modes={modes} onModesChange={() => {}} />,
    )
    await user.type(screen.getByRole('textbox'), '{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
    rerender(
      <PromptComposer value="text" isStreaming onChange={() => {}} onSubmit={onSubmit} modes={modes} onModesChange={() => {}} />,
    )
    await user.type(screen.getByRole('textbox'), '{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('does not submit while an IME composition is active', async () => {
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

  it('toggles modes through onModesChange', async () => {
    const user = userEvent.setup()
    const onModesChange = vi.fn()
    render(<Harness modes={{ ...modes, think: true }} onModesChange={onModesChange} />)
    const think = screen.getByRole('button', { name: 'Think' })
    expect(think).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Deep search' }))
    expect(onModesChange).toHaveBeenLastCalledWith({ deepSearch: true, think: true, web: false })
    await user.click(think)
    expect(onModesChange).toHaveBeenLastCalledWith({ deepSearch: false, think: false, web: false })
  })

  it('disables individual mode chips without toggling them', async () => {
    const user = userEvent.setup()
    const onModesChange = vi.fn()
    render(
      <Harness
        modes={{ ...modes, think: true }}
        onModesChange={onModesChange}
        disabledModes={{ web: true }}
      />,
    )
    const search = screen.getByRole('button', { name: 'Search' })
    expect(search).toBeDisabled()
    expect(search).toHaveAttribute('aria-pressed', 'false')
    await user.click(search)
    expect(onModesChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Think' }))
    expect(onModesChange).toHaveBeenLastCalledWith({ deepSearch: false, think: false, web: false })
  })

  it('omits chips the host hides, keeping the other chips and the toolbar', () => {
    render(
      <Harness
        visibleModes={{ deepSearch: false }}
        toolbar={<button type="button">Pick model</button>}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Deep search' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Think' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pick model' })).toBeInTheDocument()
  })

  it('shows a send button only with text and sends on click', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Harness onSubmit={onSubmit} />)
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
    await user.type(screen.getByRole('textbox'), 'hi')
    await user.click(screen.getByRole('button', { name: 'Send message' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('offers voice only when there is a handler and no text', async () => {
    const user = userEvent.setup()
    const onVoiceTrigger = vi.fn()
    render(<Harness onVoiceTrigger={onVoiceTrigger} />)
    await user.click(screen.getByRole('button', { name: 'Start voice mode' }))
    expect(onVoiceTrigger).toHaveBeenCalledTimes(1)
    await user.type(screen.getByRole('textbox'), 'a')
    expect(screen.queryByRole('button', { name: 'Start voice mode' })).toBeNull()
  })

  it('shows a stop button while streaming', async () => {
    const user = userEvent.setup()
    const onStop = vi.fn()
    render(<Harness isStreaming onStop={onStop} />)
    await user.click(screen.getByRole('button', { name: 'Stop generating' }))
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Send message' })).toBeNull()
  })

  it('renders attachments with add and remove controls', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    const onRemove = vi.fn()
    render(
      <Harness
        attachments={[{ id: 'f1', name: 'notes.txt', kind: 'file', size: '4 KB' }]}
        onAddAttachment={onAdd}
        onRemoveAttachment={onRemove}
      />,
    )
    expect(screen.getByText('notes.txt')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove notes.txt' }))
    expect(onRemove).toHaveBeenCalledWith('f1')
    await user.click(screen.getByRole('button', { name: 'Attach file' }))
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  // jsdom has no layout engine, so this pins the mechanism, not pixels: the
  // action cluster's auto start-margin keeps Send/Stop/Voice right-aligned
  // whether it shares the line with the chips or wraps onto its own, and
  // `min-w-0` lets the chips shrink and wrap before they push the actions
  // down. The visual proof is the docs home demo at a 390px viewport.
  it('keeps the actions right-aligned when the row wraps', () => {
    const states = [
      { props: { value: 'hi' }, action: 'Send message' },
      { props: { isStreaming: true, onStop: () => {} }, action: 'Stop generating' },
      { props: { onVoiceTrigger: () => {} }, action: 'Start voice mode' },
    ]
    for (const { props, action } of states) {
      const { unmount } = render(<Harness {...props} />)
      const chips = screen.getByRole('button', { name: 'Deep search' }).parentElement
      expect(chips).toHaveClass('min-w-0')
      expect(screen.getByRole('button', { name: action }).parentElement).toHaveClass('ml-auto')
      unmount()
    }
  })

  it('renders a toolbar slot beside the mode chips', () => {
    const { container } = render(<Harness toolbar={<button type="button">Pick model</button>} />)

    const chips = screen.getByRole('button', { name: 'Deep search' }).parentElement
    expect(chips).toContainElement(screen.getByRole('button', { name: 'Pick model' }))
    expect(container.querySelector('[aria-haspopup]')).toBeNull()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
  })

  it('no longer shows the Enter-to-send hint', () => {
    render(<Harness value="hello" />)

    expect(screen.queryByText('↵ Send')).toBeNull()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
  })

  it('has no a11y violations', async () => {
    const { container } = render(
      <Harness
        value="hello"
        onAddAttachment={() => {}}
        attachments={[{ id: 'f1', name: 'notes.txt', kind: 'file', size: '4 KB' }]}
        onRemoveAttachment={() => {}}
      />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
