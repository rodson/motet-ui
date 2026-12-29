import { fireEvent, render, screen } from '@testing-library/react'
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

  it('lets the host veto submission without disabling typing', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const onChange = vi.fn()
    render(<PromptComposer value="hello" onChange={onChange} onSubmit={onSubmit} canSubmit={false} />)

    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
    await user.type(screen.getByRole('textbox'), '!')
    expect(onChange).toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits again once the host allows it', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const { rerender } = render(
      <PromptComposer value="hello" onChange={() => {}} onSubmit={onSubmit} canSubmit={false} />,
    )
    await user.click(screen.getByRole('button', { name: 'Send message' }))
    expect(onSubmit).not.toHaveBeenCalled()

    rerender(<PromptComposer value="hello" onChange={() => {}} onSubmit={onSubmit} canSubmit />)
    await user.click(screen.getByRole('button', { name: 'Send message' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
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

  it('renders a model selector from models, model and onModelChange', async () => {
    const user = userEvent.setup()
    const onModelChange = vi.fn()
    render(
      <Harness
        models={[{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta' }]}
        model="a"
        onModelChange={onModelChange}
      />,
    )
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
    await user.click(trigger)
    await user.click(screen.getByRole('option', { name: /Beta/ }))
    expect(onModelChange).toHaveBeenCalledWith('b')
  })

  it('does not render a picker without both models and onModelChange', () => {
    const { container, unmount } = render(<Harness models={[{ id: 'a', name: 'Alpha' }]} />)
    expect(screen.queryByRole('button', { name: /Alpha/ })).toBeNull()
    expect(container.querySelector('[aria-haspopup]')).toBeNull()
    unmount()
    const second = render(<Harness onModelChange={() => {}} />)
    expect(second.container.querySelector('[aria-haspopup]')).toBeNull()
  })

  it('renders the built-in picker in the name-only compact layout by default', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        models={[{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta' }]}
        model="a"
        onModelChange={() => {}}
      />,
    )
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    expect(trigger.className).toContain('h-8')
    await user.click(trigger)
    expect(screen.getByRole('listbox').closest('[class*="w-[240px]"]')).not.toBeNull()
  })

  it('disables the built-in picker when every option is disabled', async () => {
    const user = userEvent.setup()
    const onModelChange = vi.fn()
    render(
      <Harness
        models={[{ id: 'a', name: 'Alpha', disabled: true }, { id: 'b', name: 'Beta', disabled: true }]}
        model="a"
        onModelChange={onModelChange}
      />,
    )
    const trigger = screen.getByRole('button', { name: /Alpha/ })
    expect(trigger).toBeDisabled()
    await user.click(trigger)
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onModelChange).not.toHaveBeenCalled()
  })

  it('shows a disabled no-models label for an empty list', () => {
    const { container, unmount } = render(<Harness models={[]} onModelChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'No models configured' })).toBeDisabled()
    expect(container.querySelector('[aria-haspopup]')).toBeNull()
    unmount()
    render(<Harness models={[]} onModelChange={() => {}} noModelsLabel="暂无模型" />)
    expect(screen.getByRole('button', { name: '暂无模型' })).toBeDisabled()
  })

  it('disables a mode chip with disabledModes and does not toggle it', async () => {
    const user = userEvent.setup()
    const onModesChange = vi.fn()
    render(<Harness modes={modes} onModesChange={onModesChange} disabledModes={{ web: true }} />)
    const search = screen.getByRole('button', { name: 'Search' })
    expect(search).toBeDisabled()
    await user.click(search)
    expect(onModesChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Think' }))
    expect(onModesChange).toHaveBeenLastCalledWith({ think: true, web: false })
  })

  it('keeps an active disabled chip filled on hover', () => {
    render(<Harness modes={{ think: true, web: false }} disabledModes={{ think: true }} />)
    const think = screen.getByRole('button', { name: 'Think' })
    expect(think).toBeDisabled()
    expect(think).toHaveAttribute('aria-pressed', 'true')
    expect(think.className).not.toContain('hover:bg-transparent')
  })

  describe('extraModes', () => {
    it('renders extra chips with aria-pressed and reports the toggled value', async () => {
      const user = userEvent.setup()
      const onToggleDeep = vi.fn()
      const onToggleFast = vi.fn()
      render(
        <Harness
          modes={modes}
          extraModes={[
            { id: 'deep', label: 'Deep', active: false, onToggle: onToggleDeep },
            { id: 'fast', label: 'Fast', active: true, onToggle: onToggleFast },
          ]}
        />,
      )

      const deep = screen.getByRole('button', { name: 'Deep' })
      const fast = screen.getByRole('button', { name: 'Fast' })
      expect(deep).toHaveAttribute('aria-pressed', 'false')
      expect(fast).toHaveAttribute('aria-pressed', 'true')

      await user.click(deep)
      expect(onToggleDeep).toHaveBeenLastCalledWith(true)
      await user.click(fast)
      expect(onToggleFast).toHaveBeenLastCalledWith(false)
    })

    it('renders extra chips without built-in modes', async () => {
      const user = userEvent.setup()
      const onToggle = vi.fn()
      render(
        <PromptComposer
          value=""
          onChange={() => {}}
          onSubmit={() => {}}
          extraModes={[{ id: 'deep', label: 'Deep', active: false, onToggle }]}
        />,
      )

      expect(screen.queryByRole('button', { name: 'Think' })).toBeNull()
      const deep = screen.getByRole('button', { name: 'Deep' })
      expect(deep).toHaveAttribute('aria-pressed', 'false')
      await user.click(deep)
      expect(onToggle).toHaveBeenCalledWith(true)
    })

    it('rejects extra chips whose id collides with think or web', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const onToggleThink = vi.fn()
      const onToggleWeb = vi.fn()
      render(
        <Harness
          modes={modes}
          extraModes={[
            { id: 'think', label: 'Custom Think', active: true, onToggle: onToggleThink },
            { id: 'web', label: 'Custom Web', active: true, onToggle: onToggleWeb },
            { id: 'notes', label: 'Notes', active: false, onToggle: vi.fn() },
          ]}
        />,
      )

      expect(screen.queryByRole('button', { name: 'Custom Think' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Custom Web' })).toBeNull()
      expect(screen.getByRole('button', { name: 'Notes' })).toBeInTheDocument()
      // The built-in chips still render unchanged.
      expect(screen.getByRole('button', { name: 'Think' })).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-pressed', 'false')
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('extraModes'))
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('"think"'))
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('"web"'))
    })

    it('does not toggle a disabled extra chip', async () => {
      const user = userEvent.setup()
      const onToggle = vi.fn()
      render(
        <Harness
          modes={modes}
          extraModes={[{ id: 'deep', label: 'Deep', active: true, disabled: true, onToggle }]}
        />,
      )

      const deep = screen.getByRole('button', { name: 'Deep' })
      expect(deep).toBeDisabled()
      expect(deep).toHaveAttribute('aria-pressed', 'true')
      await user.click(deep)
      fireEvent.click(deep)
      expect(onToggle).not.toHaveBeenCalled()
    })

    it('keeps disabledModes on built-in chips while extra chips toggle', async () => {
      const user = userEvent.setup()
      const onModesChange = vi.fn()
      const onToggle = vi.fn()
      render(
        <Harness
          modes={modes}
          onModesChange={onModesChange}
          disabledModes={{ web: true }}
          extraModes={[{ id: 'deep', label: 'Deep', active: false, onToggle }]}
        />,
      )

      const search = screen.getByRole('button', { name: 'Search' })
      expect(search).toBeDisabled()
      await user.click(search)
      expect(onModesChange).not.toHaveBeenCalled()
      await user.click(screen.getByRole('button', { name: 'Deep' }))
      expect(onToggle).toHaveBeenCalledWith(true)
    })

    it('keeps canSubmit semantics with extra chips', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      const onToggle = vi.fn()
      render(
        <Harness
          value="hello"
          canSubmit={false}
          onSubmit={onSubmit}
          extraModes={[{ id: 'deep', label: 'Deep', active: false, onToggle }]}
        />,
      )

      expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
      await user.click(screen.getByRole('button', { name: 'Deep' }))
      expect(onToggle).toHaveBeenCalledWith(true)
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('renders extra chips after built-in chips and before toolbar', () => {
      render(
        <Harness
          modes={modes}
          extraModes={[{ id: 'deep', label: 'Deep', active: false, onToggle: vi.fn() }]}
          toolbar={<button type="button">Pick model</button>}
        />,
      )

      const search = screen.getByRole('button', { name: 'Search' })
      const deep = screen.getByRole('button', { name: 'Deep' })
      const toolbar = screen.getByRole('button', { name: 'Pick model' })
      expect(search.compareDocumentPosition(deep) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(deep.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('has no a11y violations with extraModes', async () => {
      const { container } = render(
        <Harness
          value="hello"
          modes={modes}
          extraModes={[
            { id: 'deep', label: 'Deep', active: true, onToggle: vi.fn() },
            { id: 'off', label: 'Off', active: false, disabled: true, onToggle: vi.fn() },
          ]}
        />,
      )
      expect(await axe(container)).toHaveNoViolations()
    })
  })

  it('renders an attach button and attachment chips from props', async () => {
    const user = userEvent.setup()
    const onRemoveAttachment = vi.fn()
    render(
      <Harness
        attachments={[{ id: 'f1', name: 'notes.txt', size: 2048, mediaType: 'text/plain' }]}
        onAttach={vi.fn()}
        onRemoveAttachment={onRemoveAttachment}
      />,
    )

    expect(screen.getByRole('button', { name: 'Attach files' })).toBeInTheDocument()
    expect(screen.getByText('notes.txt')).toBeInTheDocument()
    expect(screen.queryByText('2.0 KB')).toBeNull()
    expect(screen.queryByText('text/plain')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Remove notes.txt' }))
    expect(onRemoveAttachment).toHaveBeenCalledWith('f1')
  })

  it('caps attachment chip width and keeps the full name available on hover', () => {
    const name = 'a-very-long-report-name-that-would-otherwise-fill-the-composer-2026.pdf'
    render(<Harness attachments={[{ id: 'f1', name, size: 2048, mediaType: 'application/pdf' }]} onAttach={() => {}} />)

    const label = screen.getByText(name)
    const chip = document.querySelector('[data-mt-attachment-chip]')
    expect(chip?.className).toContain('max-w-[240px]')
    expect(label.className).toContain('truncate')
    expect(label.className).toContain('min-w-0')
    expect(label).toHaveAttribute('title', name)
    expect(screen.queryByText('2.0 KB')).toBeNull()
    expect(screen.queryByText('application/pdf')).toBeNull()
  })

  it('reports the selected files and resets the input', async () => {
    const user = userEvent.setup()
    const onAttach = vi.fn()
    const { container } = render(<Harness attachments={[]} onAttach={onAttach} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['hello'], 'a.txt', { type: 'text/plain' })

    await user.upload(input, file)

    expect(onAttach).toHaveBeenCalledTimes(1)
    const files = onAttach.mock.calls[0][0] as File[]
    expect(files).toHaveLength(1)
    expect(files[0].name).toBe('a.txt')
    expect(input.value).toBe('')
  })

  it('re-selecting the same file reports it again', async () => {
    const user = userEvent.setup()
    const onAttach = vi.fn()
    const { container } = render(<Harness attachments={[]} onAttach={onAttach} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['hello'], 'a.txt', { type: 'text/plain' })

    await user.upload(input, file)
    await user.upload(input, file)

    expect(onAttach).toHaveBeenCalledTimes(2)
  })

  it('forwards accept to the file input', () => {
    const { container } = render(<Harness attachments={[]} onAttach={vi.fn()} accept="image/*,.docx" />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    expect(input).toHaveAttribute('accept', 'image/*,.docx')
    expect(input).toHaveProperty('multiple', true)
    expect(input.className).toContain('hidden')
  })

  it('does not render attachments without both attachments and onAttach', () => {
    const first = render(
      <Harness
        attachments={[{ id: 'f1', name: 'notes.txt', size: 12, mediaType: 'text/plain' }]}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull()
    expect(first.container.querySelector('input[type="file"]')).toBeNull()
    first.unmount()

    const second = render(<Harness onAttach={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull()
    expect(second.container.querySelector('input[type="file"]')).toBeNull()
    second.unmount()

    render(
      <Harness
        attachments={[{ id: 'f1', name: 'notes.txt', size: 12, mediaType: 'text/plain' }]}
        onAttach={vi.fn()}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Remove notes.txt' })).toBeNull()
  })

  it('keeps the attach button icon-only', () => {
    const { container } = render(<Harness attachments={[]} onAttach={() => {}} />)
    const button = screen.getByRole('button', { name: 'Attach files' })

    expect(button).toHaveTextContent('')
    expect(button.className).toContain('w-8')
    expect(container.querySelectorAll('[data-mt-composer-divider]')).toHaveLength(0)
  })

  it('orders attachment, picker and mode chips with spacing only, no dividers', () => {
    const { container } = render(
      <Harness
        modes={modes}
        models={[{ id: 'a', name: 'Alpha' }]}
        model="a"
        onModelChange={() => {}}
        attachments={[]}
        onAttach={() => {}}
      />,
    )

    expect(container.querySelectorAll('[data-mt-composer-divider]')).toHaveLength(0)
    const row = screen.getByRole('button', { name: 'Attach files' }).closest('[class*="gap-2"]')
    expect(row?.className).toContain('gap-2')
    expect(container.querySelector('[class*="gap-1.5"]')?.className).toContain('gap-1.5')

    const attach = screen.getByRole('button', { name: 'Attach files' })
    const picker = screen.getByRole('button', { name: /Alpha/ })
    const think = screen.getByRole('button', { name: 'Think' })
    expect(attach.compareDocumentPosition(picker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(picker.compareDocumentPosition(think) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('reports an attachment open with its id', async () => {
    const user = userEvent.setup()
    const onOpenAttachment = vi.fn()
    render(
      <Harness
        attachments={[{ id: 'f1', name: 'report.pdf', mediaType: 'application/pdf' }]}
        onAttach={() => {}}
        onOpenAttachment={onOpenAttachment}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open report.pdf' }))
    expect(onOpenAttachment).toHaveBeenCalledWith('f1')
  })

  it('renders document chips as outlined transparent rows with a hover-only tint', () => {
    render(
      <Harness attachments={[{ id: 'f1', name: 'report.pdf', mediaType: 'application/pdf' }]} onAttach={() => {}} />,
    )
    const chip = document.querySelector('[data-mt-attachment-chip]')
    const classes = chip?.className.split(' ') ?? []

    expect(classes).not.toContain('bg-[var(--mt-bg-hover)]')
    expect(classes).toContain('border-[var(--mt-border-default)]')
    expect(classes).toContain('hover:bg-[var(--mt-bg-hover)]')
    expect(classes).toContain('max-w-[240px]')
  })

  it('shows image attachments as thumbnails above document chips', () => {
    render(
      <Harness
        attachments={[
          { id: 'f1', name: 'photo.png', mediaType: 'image/png', url: 'data:image/png;base64,AAAA' },
          { id: 'f2', name: 'report.pdf', mediaType: 'application/pdf' },
        ]}
        onAttach={() => {}}
      />,
    )

    const thumbnail = screen.getByRole('img', { name: 'photo.png' })
    expect(thumbnail).toHaveAttribute('src', 'data:image/png;base64,AAAA')
    expect(thumbnail.className).toContain('object-cover')
    const label = screen.getByText('report.pdf')
    expect(thumbnail.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(document.querySelectorAll('img')).toHaveLength(1)
  })

  it('gives document chips a coloured icon per file kind', () => {
    render(
      <Harness
        attachments={[
          { id: 'f1', name: 'report.pdf', mediaType: 'application/pdf' },
          { id: 'f2', name: 'sheet.xlsx', mediaType: 'application/vnd.ms-excel' },
          { id: 'f3', name: 'notes.md', mediaType: 'text/markdown' },
        ]}
        onAttach={() => {}}
      />,
    )

    expect(document.querySelector('[data-mt-file-kind="pdf"]')?.className).toContain('text-[var(--mt-file-pdf)]')
    expect(document.querySelector('[data-mt-file-kind="sheet"]')?.className).toContain('text-[var(--mt-file-sheet)]')
    expect(document.querySelector('[data-mt-file-kind="doc"]')?.className).toContain('text-[var(--mt-file-doc)]')
    expect(screen.queryByText('application/pdf')).toBeNull()
    expect(screen.queryByText('text/markdown')).toBeNull()
  })

  it('falls back to a file icon when a preview fails to load', () => {
    const { container } = render(
      <Harness
        attachments={[{ id: 'f1', name: 'broken.png', mediaType: 'image/png', url: 'data:image/png;base64,not-an-image' }]}
        onAttach={() => {}}
      />,
    )

    fireEvent.error(screen.getByRole('img', { name: 'broken.png' }))
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('img', { name: 'broken.png' })).toHaveAttribute('data-mt-attachment-fallback')
  })

  it('does not load a non-data image URL', () => {
    render(
      <Harness
        attachments={[{ id: 'f1', name: 'remote.png', mediaType: 'image/png', url: 'https://example.com/remote.png' }]}
        onAttach={() => {}}
      />,
    )

    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('remote.png')).toBeInTheDocument()
    expect(document.querySelector('[data-mt-file-kind="image"]')).not.toBeNull()
  })

  it('removes an image attachment from its thumbnail', async () => {
    const user = userEvent.setup()
    const onRemoveAttachment = vi.fn()
    render(
      <Harness
        attachments={[{ id: 'f1', name: 'photo.png', mediaType: 'image/png', url: 'data:image/png;base64,AAAA' }]}
        onAttach={() => {}}
        onRemoveAttachment={onRemoveAttachment}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Remove photo.png' }))
    expect(onRemoveAttachment).toHaveBeenCalledWith('f1')
  })

  it('has no a11y violations with attachments', async () => {
    const { container } = render(
      <Harness
        value="hello"
        modes={modes}
        attachments={[{ id: 'f1', name: 'a.txt', size: 12, mediaType: 'text/plain' }]}
        onAttach={() => {}}
        onRemoveAttachment={() => {}}
      />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  it('forwards modelMenuFooter to the built-in picker only when the picker renders', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <Harness
        models={[{ id: 'a', name: 'Alpha' }]}
        model="a"
        onModelChange={() => {}}
        modelMenuFooter={<button type="button">Adjust effort</button>}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Adjust effort' })).toBeNull()
    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    await screen.findByRole('listbox')
    expect(screen.getByRole('button', { name: 'Adjust effort' })).toBeInTheDocument()
    unmount()

    render(<Harness modelMenuFooter={<button type="button">Adjust effort</button>} />)
    expect(screen.queryByRole('button', { name: 'Adjust effort' })).toBeNull()
  })

  it('has no a11y violations', async () => {
    const { container } = render(<Harness value="hello" modes={modes} />)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no a11y violations with the declarative controls', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <Harness
        value="hello"
        modes={modes}
        disabledModes={{ web: true }}
        models={[{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta', disabled: true }]}
        model="a"
        onModelChange={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Alpha/ })).toHaveAttribute('aria-haspopup', 'listbox')
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations()

    await user.click(screen.getByRole('button', { name: /Alpha/ }))
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations()
    unmount()

    render(<Harness value="hello" modes={modes} models={[]} onModelChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'No models configured' })).toBeDisabled()
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })
})
