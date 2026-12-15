import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatMessage, type ChatMessagePart } from '@/components/ai/chat-message'

const before = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

const runningProcess: ChatMessagePart = {
  type: 'process',
  status: 'running',
  steps: [{ id: 's1', kind: 'search', label: 'Searched the web: motet-ui' }],
}

const doneProcess: ChatMessagePart = {
  type: 'process',
  status: 'done',
  durationSeconds: 47,
  steps: [{ id: 's1', kind: 'search', label: 'Searched the web: motet-ui' }],
}

afterEach(() => vi.restoreAllMocks())

describe('ChatMessage', () => {
  it('renders text and process parts only', () => {
    const formatDone = vi.fn(() => '完成')
    render(
      <ChatMessage
        id="m1"
        role="assistant"
        parts={[{ type: 'text', text: 'Before' }, doneProcess, { type: 'text', text: 'After' }]}
        processLabels={{ formatDone }}
      />,
    )
    expect(formatDone).toHaveBeenCalledWith({ durationSeconds: 47, stepCount: 1 })
    const header = screen.getByRole('button', { name: /完成/ })
    expect(before(screen.getByText('Before'), header)).toBe(true)
    expect(before(header, screen.getByText('After'))).toBe(true)
    fireEvent.click(header)
    expect(screen.getByText('Searched the web: motet-ui')).toBeInTheDocument()
  })

  it('keeps the default process label for a key left out of processLabels', () => {
    render(<ChatMessage id="m" role="assistant" parts={[runningProcess]} />)
    expect(screen.getByRole('button', { name: /Working…/ })).toBeInTheDocument()
  })

  it('forces a process part to running while streaming', () => {
    render(
      <ChatMessage
        id="m"
        role="assistant"
        streaming
        parts={[{ ...doneProcess, status: 'done' }]}
      />,
    )
    expect(screen.getByRole('button', { name: /Working…/ })).toBeInTheDocument()
    expect(screen.queryByText(/Worked for/)).toBeNull()
  })

  it('forwards renderStepDetail to the process block', () => {
    const withDetail: ChatMessagePart[] = [
      {
        type: 'process',
        status: 'done',
        durationSeconds: 1,
        steps: [{ id: 'a', kind: 'thinking', label: 'Thought: x', detail: 'Two\nlines' }],
      },
    ]
    const { rerender } = render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={withDetail}
        renderStepDetail={() => <em>rendered</em>}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Worked for 1s/ }))
    fireEvent.click(screen.getByRole('button', { name: /Thought: x/ }))
    expect(screen.getByText('rendered')).toBeInTheDocument()
    rerender(<ChatMessage id="m" role="assistant" parts={withDetail} />)
    expect(screen.getByText(/Two\s+lines/)).toBeInTheDocument()
    expect(screen.queryByText('rendered')).toBeNull()
  })

  it('keeps the process block mounted when the answer text arrives', () => {
    const { rerender } = render(<ChatMessage id="m" role="assistant" parts={[runningProcess]} />)
    const header = screen.getByRole('button', { name: /Working/ })
    expect(header).toHaveAttribute('aria-expanded', 'true')
    rerender(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[runningProcess, { type: 'text', text: 'Answer' }]}
      />,
    )
    expect(screen.getByRole('button', { name: /Working/ })).toBe(header)
    expect(header).toHaveAttribute('aria-expanded', 'true')
  })

  it('renders `content` the same as a single text part', () => {
    const a = render(<ChatMessage id="m" role="assistant" content="Hello there" />)
    const fromContent = a.container.innerHTML
    a.unmount()
    const b = render(
      <ChatMessage id="m" role="assistant" parts={[{ type: 'text', text: 'Hello there' }]} />,
    )
    expect(b.container.innerHTML).toBe(fromContent)
  })

  it('renders assistant markdown by default', () => {
    const { container } = render(<ChatMessage id="m" role="assistant" content="**bold**" />)
    expect(screen.getByText('bold').tagName).toBe('STRONG')
    expect(container.querySelector('.motet-markdown')).not.toBeNull()
  })

  it('keeps user bubbles as plain text', () => {
    const { container } = render(<ChatMessage id="m" role="user" content="**bold**" />)
    expect(screen.getByText('**bold**')).toBeInTheDocument()
    expect(container.querySelector('.whitespace-pre-line')).not.toBeNull()
    expect(container.querySelector('.motet-markdown')).toBeNull()
  })

  it('lets renderText override both roles', () => {
    for (const role of ['assistant', 'user'] as const) {
      const { container, unmount } = render(
        <ChatMessage
          id="m"
          role={role}
          content="a"
          renderText={(p) => <p data-testid="custom">{p.text}</p>}
        />,
      )
      expect(screen.getByTestId('custom')).toBeInTheDocument()
      expect(container.querySelector('.motet-markdown')).toBeNull()
      unmount()
    }
  })

  it('copies raw markdown source', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
    const onCopy = vi.fn()
    render(<ChatMessage id="m" role="assistant" content="**bold**" onCopy={onCopy} />)
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('**bold**')
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  it('copies the text parts and skips the process block', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
    render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{ type: 'text', text: 'One' }, runningProcess, { type: 'text', text: 'Two' }]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('One\n\nTwo')
  })

  it('reports clipboard failures through onCopyError', async () => {
    const user = userEvent.setup()
    const error = new Error('denied')
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({
      writeText: vi.fn().mockRejectedValue(error),
    } as unknown as Clipboard)
    const onCopy = vi.fn()
    const onCopyError = vi.fn()
    render(
      <ChatMessage id="m" role="assistant" content="x" onCopy={onCopy} onCopyError={onCopyError} />,
    )
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(onCopyError).toHaveBeenCalledWith(error))
    expect(onCopy).not.toHaveBeenCalled()
  })

  it('reports a missing clipboard through onCopyError', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue(undefined as unknown as Clipboard)
    const onCopyError = vi.fn()
    render(<ChatMessage id="m" role="assistant" content="x" onCopyError={onCopyError} />)
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(onCopyError).toHaveBeenCalledTimes(1)
  })

  it('marks the streaming text part for inline cursor placement', () => {
    const { container, rerender } = render(
      <ChatMessage id="m" role="assistant" content="hi" streaming />,
    )
    expect(container.querySelectorAll('.motet-markdown-streaming')).toHaveLength(1)
    rerender(<ChatMessage id="m" role="assistant" content="hi" />)
    expect(container.querySelector('.motet-markdown-streaming')).toBeNull()
  })

  it('turns only a final paragraph or heading inline while streaming', () => {
    const last = (content: string) => {
      const { container, unmount } = render(
        <ChatMessage id="m" role="assistant" content={content} streaming />,
      )
      const display = getComputedStyle(
        container.querySelector('.motet-markdown')!.lastElementChild!,
      ).display
      unmount()
      return display
    }

    expect(last('Intro\n\nHalf a sentence')).toBe('inline')
    expect(last('Intro\n\n## Heading')).toBe('inline')
    // A list or table keeps its own box; the cursor goes below it.
    expect(last('Intro\n\n- one\n- two')).toBe('block')
    expect(last('Intro\n\n| a | b |\n| - | - |\n| 1 | 2 |')).toBe('block')
  })

  it('keeps the streaming cursor after the last text part', () => {
    const { container } = render(
      <ChatMessage
        id="m"
        role="assistant"
        streaming
        parts={[
          { type: 'text', text: 'first' },
          { type: 'text', text: 'second' },
        ]}
      />,
    )
    const cursors = container.querySelectorAll('.motet-streaming-cursor')
    expect(cursors).toHaveLength(1)
    const wrapper = container.querySelectorAll('.motet-markdown')[1]!.parentElement!
    expect(wrapper).toContainElement(cursors[0] as HTMLElement)
    expect(before(screen.getByText('second'), cursors[0] as HTMLElement)).toBe(true)
  })

  it('hides actions while streaming', () => {
    const { container, rerender } = render(
      <ChatMessage id="m" role="assistant" content="partial" streaming />,
    )
    expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()
    expect(screen.queryByRole('button', { name: /copy/i })).toBeNull()
    expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
    rerender(<ChatMessage id="m" role="assistant" content="partial" />)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
  })

  it('renders no actions except Copy', () => {
    render(<ChatMessage id="m" role="assistant" content="x" />)
    const actions = screen.getByRole('group', { name: 'Message actions' })
    expect(within(actions).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Copy',
    ])
    for (const name of ['Good response', 'Bad response', 'Regenerate', 'Read aloud']) {
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
  })

  it('renders no action bar for a process-only reply, which has nothing to copy', () => {
    render(<ChatMessage id="m" role="assistant" parts={[runningProcess]} />)
    expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
  })

  it('renders no avatar column by default', () => {
    const { container } = render(<ChatMessage id="m" role="assistant" content="hi" />)
    expect(container.querySelector('[data-slot="avatar"]')).toBeNull()
  })

  it('still renders a host-supplied avatar', () => {
    const { container } = render(
      <ChatMessage id="m" role="assistant" content="hi" avatar={<i data-testid="custom-avatar" />} />,
    )
    expect(container.querySelector('[data-slot="avatar"]')).not.toBeNull()
    expect(screen.getByTestId('custom-avatar')).toBeInTheDocument()
  })

  it('renders no avatar and no actions for the user role', () => {
    const { container } = render(<ChatMessage id="m" role="user" content="question" />)
    expect(container.querySelector('[data-slot="avatar"]')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('question')).toBeInTheDocument()
  })

  it('shows the model name and timestamp', () => {
    render(
      <ChatMessage id="m" role="assistant" content="x" modelName="Balanced" timestamp="10:42" />,
    )
    expect(screen.getByText('Balanced')).toBeInTheDocument()
    expect(screen.getByText('10:42')).toBeInTheDocument()
  })

  it('centers the model-name row on a host-supplied avatar', () => {
    const { container } = render(
      <div className="motet">
        <ChatMessage
          id="m"
          role="assistant"
          content="x"
          modelName="Balanced"
          avatar={<i />}
        />
      </div>,
    )
    const avatar = container.querySelector<HTMLElement>('[data-slot="avatar"]')!
    const label = screen.getByText('Balanced')
    const row = label.parentElement!

    // jsdom has no layout, so derive the two vertical centres from the
    // compiled stylesheet: the avatar's margin + half its fixed height, and
    // half the header's height (an auto-height flex row centres its line box).
    const avatarStyle = getComputedStyle(avatar)
    const avatarCenter =
      parseFloat(avatarStyle.marginTop || '0') + parseFloat(avatarStyle.height) / 2
    const rowStyle = getComputedStyle(row)
    const rowHeight = Number.isFinite(parseFloat(rowStyle.height))
      ? parseFloat(rowStyle.height)
      : parseFloat(getComputedStyle(label).lineHeight)

    expect(avatarCenter).toBe(rowHeight / 2)
  })

  it('forwards ref and merges className on the root', () => {
    const ref = { current: null as HTMLDivElement | null }
    render(<ChatMessage ref={ref} id="m" role="assistant" content="x" className="extra" data-x="1" />)
    expect(ref.current).toHaveClass('extra')
    expect(ref.current).toHaveAttribute('data-x', '1')
  })

  it('has no a11y violations (assistant)', async () => {
    const { container } = render(
      <ChatMessage
        id="m"
        role="assistant"
        modelName="Balanced"
        timestamp="10:42"
        parts={[{ type: 'text', text: '**bold**' }, runningProcess]}
        onCopy={() => {}}
      />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
