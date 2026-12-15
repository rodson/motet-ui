import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatMessage, type ChatMessagePart } from '@/components/ai/chat-message'

const parts: ChatMessagePart[] = [
  { type: 'text', text: 'First paragraph' },
  {
    type: 'reasoning',
    status: 'done',
    durationSeconds: 2,
    steps: [{ id: 's1', label: 'Check the docs' }],
  },
  { type: 'tool', tool: { id: 't1', name: 'web_search', status: 'success', durationMs: 120 } },
  {
    type: 'sources',
    sources: [{ id: 'a', title: 'A', url: 'https://example.com/a', domain: 'example.com' }],
  },
]

const before = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

afterEach(() => vi.restoreAllMocks())

describe('ChatMessage', () => {
  it('renders every part type in order', () => {
    render(<ChatMessage id="m1" role="assistant" parts={parts} />)
    const text = screen.getByText('First paragraph')
    const reasoning = screen.getByText('Thought for 2s')
    const tool = screen.getByText('web_search')
    const sources = screen.getByText('1 source')
    expect(before(text, reasoning)).toBe(true)
    expect(before(reasoning, tool)).toBe(true)
    expect(before(tool, sources)).toBe(true)
  })

  it('renders code, file and data parts', () => {
    render(
      <ChatMessage
        id="m1"
        role="assistant"
        parts={[
          { type: 'code', code: 'const a = 1', language: 'ts', filename: 'a.ts' },
          { type: 'file', name: 'report.pdf', size: '2 MB' },
          { type: 'data', data: { n: 7 } },
        ]}
        renderData={(part) => <div data-testid="data">{JSON.stringify(part.data)}</div>}
      />,
    )
    expect(screen.getByText('a.ts')).toBeInTheDocument()
    expect(screen.getByText('report.pdf')).toBeInTheDocument()
    expect(screen.getByText('2 MB')).toBeInTheDocument()
    expect(screen.getByTestId('data')).toHaveTextContent('{"n":7}')
  })

  it('renders nothing for data parts by default', () => {
    const { container } = render(
      <ChatMessage id="m1" role="assistant" parts={[{ type: 'data', data: { secret: 1 } }]} />,
    )
    expect(container).not.toHaveTextContent('secret')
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

  it('lets renderText override text rendering', () => {
    render(
      <ChatMessage
        id="m"
        role="assistant"
        content="bold me"
        renderText={(part) => <strong>{part.text}</strong>}
      />,
    )
    expect(screen.getByText('bold me').tagName).toBe('STRONG')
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
    // A list, table or code card keeps its own box; the cursor goes below it.
    expect(last('Intro\n\n- one\n- two')).toBe('block')
    expect(last('Intro\n\n| a | b |\n| - | - |\n| 1 | 2 |')).toBe('block')
    expect(last('Intro\n\n```ts\nconst a = 1')).toBe('block')
  })

  it('keeps fenced code mounted across chunks and the end of the turn', () => {
    const text = 'Here:\n\n```ts\nconst a = 1\n```'
    const { container, rerender } = render(
      <ChatMessage id="m" role="assistant" content={text} streaming />,
    )
    const region = container.querySelector('[role="region"]')

    rerender(<ChatMessage id="m" role="assistant" content={`${text}\n\nmore`} streaming />)
    expect(container.querySelector('[role="region"]')).toBe(region)
    rerender(<ChatMessage id="m" role="assistant" content={`${text}\n\nmore`} />)
    expect(container.querySelector('[role="region"]')).toBe(region)
  })

  it('copies raw markdown source', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
    render(<ChatMessage id="m" role="assistant" content="**bold**" />)
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('**bold**')
  })

  it('appends exactly one cursor, after the last text part, while streaming', () => {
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

  it('renders reasoning text as a single step when steps are absent', () => {
    render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{ type: 'reasoning', status: 'thinking', text: 'Considering options' }]}
      />,
    )
    // thinking reasoning opens by default
    expect(screen.getByText('Considering options')).toBeInTheDocument()
  })

  it('replaces the default glyph with the avatar prop', () => {
    const { container, rerender } = render(<ChatMessage id="m" role="assistant" content="hi" />)
    expect(container.querySelector('[data-slot="avatar"] svg')).not.toBeNull()
    rerender(
      <ChatMessage id="m" role="assistant" content="hi" avatar={<i data-testid="custom-avatar" />} />,
    )
    expect(screen.getByTestId('custom-avatar')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="avatar"] svg')).toBeNull()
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

  it('centers the model-name row on the avatar', () => {
    const { container } = render(
      <div className="motet">
        <ChatMessage id="m" role="assistant" content="x" modelName="Balanced" />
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

  it('shows a streaming cursor and hides actions while streaming', () => {
    const { container } = render(
      <ChatMessage id="m" role="assistant" content="partial" streaming />,
    )
    expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()
    expect(screen.queryByRole('button', { name: /copy/i })).toBeNull()
  })

  it('fires onVoteChange from controlled vote buttons and toggles off', async () => {
    const user = userEvent.setup()
    const onVoteChange = vi.fn()
    const { rerender } = render(
      <ChatMessage id="m" role="assistant" content="x" vote={null} onVoteChange={onVoteChange} />,
    )
    const up = screen.getByRole('button', { name: 'Good response' })
    expect(up).toHaveAttribute('aria-pressed', 'false')
    await user.click(up)
    expect(onVoteChange).toHaveBeenLastCalledWith('up')
    rerender(
      <ChatMessage id="m" role="assistant" content="x" vote="up" onVoteChange={onVoteChange} />,
    )
    expect(screen.getByRole('button', { name: 'Good response' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(screen.getByRole('button', { name: 'Good response' }))
    expect(onVoteChange).toHaveBeenLastCalledWith(null)
    await user.click(screen.getByRole('button', { name: 'Bad response' }))
    expect(onVoteChange).toHaveBeenLastCalledWith('down')
  })

  it('renders optional actions only when their handler is provided', () => {
    const { rerender } = render(<ChatMessage id="m" role="assistant" content="x" />)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    for (const name of ['Good response', 'Bad response', 'Regenerate', 'Read aloud']) {
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
    expect(screen.queryByRole('button', { name: /share/i })).toBeNull()
    rerender(
      <ChatMessage
        id="m"
        role="assistant"
        content="x"
        onRegenerate={() => {}}
        onSpeak={() => {}}
        onVoteChange={() => {}}
      />,
    )
    for (const name of ['Good response', 'Bad response', 'Regenerate', 'Read aloud']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('shows the action bar for a tool-only reply, without a copy button', () => {
    render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{ type: 'tool', tool: { id: 't', name: 'tool', status: 'success' } }]}
        onRegenerate={() => {}}
        onVoteChange={() => {}}
      />,
    )
    expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Regenerate' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Good response' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
  })

  it('renders no action bar when no action is available', () => {
    render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{ type: 'tool', tool: { id: 't', name: 'tool', status: 'success' } }]}
      />,
    )
    expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
  })

  it('wires regenerate and a controlled speaking state', async () => {
    const user = userEvent.setup()
    const onRegenerate = vi.fn()
    const onSpeak = vi.fn()
    const { rerender } = render(
      <ChatMessage id="m" role="assistant" content="x" onRegenerate={onRegenerate} onSpeak={onSpeak} />,
    )
    await user.click(screen.getByRole('button', { name: 'Regenerate' }))
    expect(onRegenerate).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Read aloud' }))
    expect(onSpeak).toHaveBeenCalledTimes(1)
    rerender(
      <ChatMessage id="m" role="assistant" content="x" speaking onSpeak={onSpeak} />,
    )
    expect(screen.getByRole('button', { name: 'Stop reading' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('copies the concatenated text parts and reports success', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
    const onCopy = vi.fn()
    render(
      <ChatMessage
        id="m"
        role="assistant"
        onCopy={onCopy}
        parts={[
          { type: 'text', text: 'One' },
          { type: 'tool', tool: { id: 't', name: 'tool', status: 'success' } },
          { type: 'text', text: 'Two' },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('One\n\nTwo')
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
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
        parts={parts}
        vote={null}
        onVoteChange={() => {}}
        onRegenerate={() => {}}
        onSpeak={() => {}}
      />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  describe('reasoningLabels', () => {
    it('reaches the thinking label of a reasoning part', () => {
      render(
        <ChatMessage
          id="r1"
          role="assistant"
          reasoningLabels={{ thinking: '思考中…' }}
          parts={[{ type: 'reasoning', status: 'thinking', text: 'x' }]}
        />,
      )
      expect(screen.getByText('思考中…')).toBeInTheDocument()
      expect(screen.queryByText('Thinking and verifying steps…')).toBeNull()
    })

    it('reaches formatDone and receives null when duration is missing', () => {
      const formatDone = vi.fn((s: number | null) => (s === null ? '已思考' : `思考了 ${s} 秒`))
      render(
        <ChatMessage
          id="r2"
          role="assistant"
          reasoningLabels={{ formatDone }}
          parts={[
            { type: 'reasoning', status: 'done', text: 'a' },
            { type: 'reasoning', status: 'done', durationSeconds: 0, text: 'b' },
          ]}
        />,
      )
      expect(screen.getByText('已思考')).toBeInTheDocument()
      expect(screen.getByText('思考了 0 秒')).toBeInTheDocument()
    })

    it('renders "Thought" without a duration claim by default', () => {
      render(
        <ChatMessage id="r3" role="assistant" parts={[{ type: 'reasoning', status: 'done', text: 'a' }]} />,
      )
      expect(screen.queryByText(/Thought for/)).toBeNull()
      expect(screen.getByText('Thought')).toBeInTheDocument()
    })

    it('keeps the default for a label left out of a partial object', () => {
      render(
        <ChatMessage
          id="r4"
          role="assistant"
          reasoningLabels={{ formatDone: () => '完' }}
          parts={[{ type: 'reasoning', status: 'thinking', text: 'a' }]}
        />,
      )
      expect(screen.getByText('Thinking and verifying steps…')).toBeInTheDocument()
    })
  })

  describe('process part', () => {
    const process: ChatMessagePart = {
      type: 'process',
      status: 'done',
      durationSeconds: 47,
      steps: [{ id: 'a', kind: 'search', label: 'Searched the web: motet-ui' }],
    }

    it('renders a process part in order, between the other parts', () => {
      render(
        <ChatMessage
          id="m"
          role="assistant"
          parts={[{ type: 'text', text: 'Before' }, process, { type: 'text', text: 'After' }]}
        />,
      )
      const header = screen.getByRole('button', { name: /Worked for 47s/ })
      expect(before(screen.getByText('Before'), header)).toBe(true)
      expect(before(header, screen.getByText('After'))).toBe(true)
    })

    it('reaches processLabels, and keeps the default for a key left out', () => {
      const formatDone = vi.fn(() => '完成')
      const { rerender } = render(
        <ChatMessage id="m" role="assistant" processLabels={{ formatDone }} parts={[{ ...process, status: 'running' }]} />,
      )
      expect(screen.getByText('Working…')).toBeInTheDocument()
      rerender(<ChatMessage id="m" role="assistant" processLabels={{ formatDone }} parts={[process]} />)
      expect(formatDone).toHaveBeenCalledWith({ durationSeconds: 47, stepCount: 1 })
      expect(screen.getByText('完成')).toBeInTheDocument()
    })

    it('keeps the block mounted when the answer text arrives', () => {
      const running: ChatMessagePart = { type: 'process', status: 'running', steps: process.steps }
      const { rerender } = render(<ChatMessage id="m" role="assistant" parts={[running]} />)
      const header = screen.getByRole('button', { name: /Working/ })
      expect(header).toHaveAttribute('aria-expanded', 'true')
      rerender(<ChatMessage id="m" role="assistant" parts={[running, { type: 'text', text: 'Answer' }]} />)
      expect(screen.getByRole('button', { name: /Working/ })).toBe(header)
      expect(header).toHaveAttribute('aria-expanded', 'true')
    })

    it('copies the text parts only', async () => {
      const user = userEvent.setup()
      const writeText = vi.fn().mockResolvedValue(undefined)
      vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
      render(<ChatMessage id="m" role="assistant" parts={[process, { type: 'text', text: 'Only this' }]} />)
      await user.click(screen.getByRole('button', { name: 'Copy' }))
      expect(writeText).toHaveBeenCalledWith('Only this')
    })

    it('shows a process part while streaming', () => {
      render(<ChatMessage id="m" role="assistant" streaming parts={[{ ...process, status: 'running' }]} />)
      expect(screen.getByRole('button', { name: /Working/ })).toBeInTheDocument()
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
        <ChatMessage id="m" role="assistant" parts={withDetail} renderStepDetail={() => <em>rendered</em>} />,
      )
      fireEvent.click(screen.getByRole('button', { name: /Worked for 1s/ }))
      fireEvent.click(screen.getByRole('button', { name: /Thought: x/ }))
      expect(screen.getByText('rendered')).toBeInTheDocument()
      rerender(<ChatMessage id="m" role="assistant" parts={withDetail} />)
      expect(screen.getByText(/Two\s+lines/)).toBeInTheDocument()
      expect(screen.queryByText('rendered')).toBeNull()
    })
  })
})

