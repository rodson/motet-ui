import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatMessage, type ChatMessagePart } from '@/components/ai/chat-message'
import { MotetProvider } from '@/components/foundation/provider'
import type { MotetLabels } from '@/lib/motet-labels'
import type { ArtifactFile as AiArtifactFile, PlanStep as AiPlanStep } from '@/ai'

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
    expect(formatDone).toHaveBeenCalledWith(expect.objectContaining({ durationSeconds: 47, stepCount: 1 }))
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

  it('forwards structured process steps to the timeline', () => {
    const withStructuredStep: ChatMessagePart[] = [
      {
        type: 'process',
        status: 'done',
        durationSeconds: 1,
        steps: [
          {
            id: 's1', kind: 'tool', label: 'Ran sort', badge: 'sort', meta: 'quick · desc',
            sections: [{ label: 'Result', text: '[7, 3, 2, 0, -1]' }],
          },
        ],
      },
    ]
    render(<ChatMessage id="m" role="assistant" parts={withStructuredStep} />)
    fireEvent.click(screen.getByRole('button', { name: /Worked for 1s/ }))
    fireEvent.click(screen.getByRole('button', { name: /Ran sort/ }))
    expect(screen.getByText('sort')).toBeInTheDocument()
    expect(screen.getByText('Result')).toBeInTheDocument()
    expect(screen.getByText('[7, 3, 2, 0, -1]')).toBeInTheDocument()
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

  it('forwards processIcon and copy callbacks to the process timeline', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
    const onCopy = vi.fn()
    const onCopyError = vi.fn()
    render(
      <ChatMessage
        id="m"
        role="assistant"
        processIcon={<svg data-testid="hdr" />}
        onCopyStep={onCopy}
        onCopyStepError={onCopyError}
        parts={[{
          type: 'process',
          status: 'done',
          steps: [{ id: 'c', kind: 'edit', copy: { text: '+a' }, sections: [{ label: 'Input', text: '{}' }] }],
        }]}
      />,
    )

    const header = screen.getByRole('button', { name: /Done/ })
    expect(within(header).getByTestId('hdr')).toBeInTheDocument()
    await user.click(header)
    await user.click(screen.getByRole('button', { name: 'Copy step' }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c', kind: 'edit' }),
    ))
    expect(writeText).toHaveBeenCalledWith('+a')
    expect(onCopyError).not.toHaveBeenCalled()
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

  it('keeps an expanded process step when a new part kind arrives before it', () => {
    const process: ChatMessagePart = {
      type: 'process',
      status: 'running',
      steps: [{ id: 's1', kind: 'search', label: 'Searched the web', detail: 'two results' }],
    }
    const { rerender } = render(<ChatMessage id="m" role="assistant" parts={[process]} />)
    const header = screen.getByRole('button', { name: /Working/ })
    const step = screen.getByRole('button', { name: /Searched the web/ })
    fireEvent.click(step)
    expect(screen.getByText('two results')).toBeInTheDocument()

    rerender(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[
          { type: 'plan', steps: [{ id: 'p1', label: 'Scope the query', status: 'completed' }] },
          process,
        ]}
      />,
    )
    expect(screen.getByRole('button', { name: /Working/ })).toBe(header)
    expect(screen.getByRole('button', { name: /Searched the web/ })).toBe(step)
    expect(screen.getByText('two results')).toBeInTheDocument()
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

  it('aligns the process header and copy icon with the text column when there is no avatar', () => {
    const { container } = render(
      <div className="motet">
        <ChatMessage
          id="m"
          role="assistant"
          parts={[
            { type: 'process', status: 'done', durationSeconds: 7.2, steps: [{ id: 's1', kind: 'search', label: 'Searched the web: nba' }] },
            { type: 'text', text: 'Answer.' },
          ]}
        />
      </div>,
    )
    const header = screen.getByRole('button', { name: /Worked for 7.2s/ })
    const headerStyle = getComputedStyle(header)
    const headerInset = parseFloat(headerStyle.marginLeft || '0') + parseFloat(headerStyle.paddingLeft || '0')
    expect(headerInset).toBe(0)

    const actions = screen.getByRole('group', { name: 'Message actions' })
    const copy = within(actions).getByRole('button', { name: 'Copy' })
    const copyStyle = getComputedStyle(copy)
    // A 28px square button with a 14px icon centres it 7px in; the group's
    // negative margin cancels that so the icon starts at the text edge too.
    const iconInset = parseFloat(getComputedStyle(actions).marginLeft || '0') +
      (parseFloat(copyStyle.width || '0') - 14) / 2
    expect(Math.abs(iconInset)).toBeLessThanOrEqual(2)
    expect(container.querySelector('[data-slot="avatar"]')).toBeNull()
  })

  it('forwards ref and merges className on the root', () => {
    const ref = { current: null as HTMLDivElement | null }
    render(<ChatMessage ref={ref} id="m" role="assistant" content="x" className="extra" data-x="1" />)
    expect(ref.current).toHaveClass('extra')
    expect(ref.current).toHaveAttribute('data-x', '1')
  })

  const sources: ChatMessagePart = {
    type: 'sources',
    sources: [
      { id: 's1', title: 'ESPN scores', url: 'https://www.espn.com/nba', favicon: 'https://cdn.test/espn.png' },
      { id: 's2', title: 'NBA schedule', url: 'https://www.nba.com/schedule', domain: 'nba.com' },
      { id: 's3', title: 'A third page', url: 'https://example.org/page' },
    ],
  }

  it('renders a sources trigger and opens a portalled panel', async () => {
    const user = userEvent.setup()
    render(<ChatMessage id="m" role="assistant" parts={[{ type: 'text', text: 'Answer.' }, sources]} />)

    const trigger = screen.getByRole('button', { name: /3 sources/ })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByRole('dialog', { name: 'Sources' })
    expect(panel.closest('[data-motet-portal]')).not.toBeNull()
    const links = within(panel).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining('ESPN scores'),
      expect.stringContaining('NBA schedule'),
      expect.stringContaining('A third page'),
    ])
    expect(links[0]).toHaveAttribute('href', 'https://www.espn.com/nba')
    expect(links[0]).toHaveAttribute('target', '_blank')
    expect(links[0]).toHaveAttribute('rel', 'noreferrer noopener')
    const favicon = within(panel).getByRole('link', { name: /ESPN scores/ }).querySelector('img')
    expect(favicon).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(within(panel).getByText('espn.com')).toBeInTheDocument()
    expect(within(panel).getByText('nba.com')).toBeInTheDocument()
  })

  it('does not render sources for a user message', () => {
    render(<ChatMessage id="m" role="user" parts={[{ type: 'text', text: 'Hi' }, sources]} />)
    expect(screen.queryByRole('button', { name: /sources/ })).toBeNull()
  })

  it('holds back the sources trigger while streaming', () => {
    render(<ChatMessage id="m" role="assistant" streaming parts={[{ type: 'text', text: 'Partial' }, sources]} />)
    expect(screen.queryByRole('button', { name: /sources/ })).toBeNull()
  })

  it('skips unsafe source urls', async () => {
    const user = userEvent.setup()
    render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{
          type: 'sources',
          sources: [
            { id: 'a', title: 'Bad', url: 'javascript:alert(1)' },
            { id: 'b', title: 'Relative', url: '/relative' },
            { id: 'c', title: 'Safe', url: 'https://safe.test/p' },
          ],
        }]}
      />,
    )
    await user.click(screen.getByRole('button', { name: /3 sources/ }))
    expect(within(screen.getByRole('dialog', { name: 'Sources' })).getAllByRole('link')).toHaveLength(1)
  })

  it('closes the sources popover with Escape and outside clicks', async () => {
    const user = userEvent.setup()
    render(<ChatMessage id="m" role="assistant" parts={[sources]} />)
    const trigger = screen.getByRole('button', { name: /3 sources/ })
    await user.click(trigger)
    expect(screen.getByRole('dialog', { name: 'Sources' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Sources' })).toBeNull()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
    await user.click(trigger)
    await user.click(document.body)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Sources' })).toBeNull())
  })

  it('focuses the first source link on open and restores focus on Escape', async () => {
    const user = userEvent.setup()
    render(<ChatMessage id="m" role="assistant" parts={[sources]} />)
    const trigger = screen.getByRole('button', { name: /3 sources/ })
    await user.click(trigger)
    const first = within(screen.getByRole('dialog', { name: 'Sources' })).getAllByRole('link')[0]
    expect(first).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(trigger).toHaveFocus()
  })

  it('closes an open popover when keyboard focus moves to another message', async () => {
    const user = userEvent.setup()
    const two: ChatMessagePart = { type: 'sources', sources: (sources as Extract<ChatMessagePart, { type: 'sources' }>).sources.slice(0, 2) }
    render(
      <>
        <ChatMessage id="a" role="assistant" parts={[sources]} />
        <ChatMessage id="b" role="assistant" parts={[two]} />
      </>,
    )
    const firstTrigger = screen.getByRole('button', { name: /3 sources/ })
    const secondTrigger = screen.getByRole('button', { name: /2 sources/ })
    await user.click(firstTrigger)
    expect(screen.getAllByRole('dialog', { name: 'Sources' })).toHaveLength(1)
    fireEvent.focusIn(secondTrigger)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Sources' })).toBeNull())
    await user.click(secondTrigger)
    expect(screen.getAllByRole('dialog', { name: 'Sources' })).toHaveLength(1)
  })

  it('reports a file part open', async () => {
    const user = userEvent.setup()
    const onOpenFile = vi.fn()
    render(
      <ChatMessage
        id="m"
        role="user"
        parts={[{ type: 'file', mediaType: 'application/pdf', filename: 'report.pdf' }]}
        onOpenFile={onOpenFile}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open report.pdf' }))
    expect(onOpenFile).toHaveBeenCalledWith(
      expect.objectContaining({ mediaType: 'application/pdf', filename: 'report.pdf' }),
    )
  })

  it('renders a file part with a coloured type icon and no media-type badge', () => {
    const { rerender } = render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[
          { type: 'file', mediaType: 'application/pdf', filename: 'report.pdf' },
          { type: 'text', text: 'Done' },
        ]}
      />,
    )
    const name = screen.getByText('report.pdf')
    expect(screen.queryByText('application/pdf')).toBeNull()
    expect(document.querySelector('[data-mt-file-kind="pdf"]')).not.toBeNull()
    expect(name).toHaveAttribute('title', 'report.pdf')
    expect(document.querySelector('[data-mt-attachment-chip]')?.className).toContain('max-w-[240px]')
    const done = screen.getByText('Done')
    expect(before(name, done)).toBe(true)

    rerender(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{ type: 'file', mediaType: 'text/csv' }, { type: 'text', text: 'Done' }]}
      />,
    )
    // Without a filename the media type stands in for the name, once.
    const fallback = screen.getAllByText('text/csv')
    expect(fallback).toHaveLength(1)
    expect(document.querySelector('[data-mt-file-kind="sheet"]')).not.toBeNull()
    expect(before(fallback[0], screen.getByText('Done'))).toBe(true)
  })

  it('puts thumbnails and inline file references inside one user bubble', () => {
    const { container } = render(
      <ChatMessage
        id="m"
        role="user"
        parts={[
          { type: 'file', mediaType: 'image/png', filename: 'a.png', url: 'data:image/png;base64,AAAA' },
          { type: 'file', mediaType: 'image/jpeg', filename: 'b.jpg', url: 'data:image/jpeg;base64,BBBB' },
          { type: 'file', mediaType: 'application/pdf', filename: 'report.pdf' },
          { type: 'file', mediaType: 'application/vnd.ms-excel', filename: 'sheet.xls' },
          { type: 'text', text: 'What is this?' },
        ]}
      />,
    )
    const bubble = container.querySelector('.bg-\\[var\\(--mt-bg-user-bubble\\)\\]')
    const previews = container.querySelector('[data-slot="file-previews"]')
    const references = container.querySelector('[data-slot="file-references"]')
    const text = screen.getByText('What is this?')

    expect(bubble).not.toBeNull()
    expect(bubble?.className).toContain('text-left')
    expect(bubble?.className).not.toContain('text-right')
    expect(previews?.className).toContain('justify-start')
    expect(bubble).toContainElement(previews as HTMLElement)
    expect(bubble).toContainElement(references as HTMLElement)
    expect(bubble).toContainElement(text)
    // An inline formatting context lets the text wrap around the references.
    expect(references?.className).toContain('inline')
    expect(references?.className).not.toContain('flex-wrap')
    expect(references?.parentElement?.className).not.toContain('flex-wrap')
    expect(previews?.querySelectorAll('img')).toHaveLength(2)
    expect(references?.querySelectorAll('[data-mt-file-kind]')).toHaveLength(2)
    expect(references?.querySelectorAll('[data-mt-file-kind]')[0]).toHaveAttribute('data-mt-file-kind', 'pdf')
    expect(references?.querySelectorAll('[data-mt-file-kind]')[1]).toHaveAttribute('data-mt-file-kind', 'sheet')
    expect(before(previews!, references!)).toBe(true)
    expect(before(references!, text)).toBe(true)
    expect(container.querySelector('[data-slot="file-chips"]')).toBeNull()
  })

  it('uses the same bubble for documents only, with no thumbnail row', () => {
    const { container } = render(
      <ChatMessage
        id="m"
        role="user"
        parts={[
          { type: 'file', mediaType: 'application/pdf', filename: 'report.pdf' },
          { type: 'text', text: 'Summarise it' },
        ]}
      />,
    )
    expect(container.querySelector('[data-slot="file-previews"]')).toBeNull()
    expect(container.querySelector('[data-slot="file-references"]')).not.toBeNull()
    expect(container.querySelectorAll('.bg-\\[var\\(--mt-bg-user-bubble\\)\\]')).toHaveLength(1)
  })

  it('uses the same bubble for images only, with no reference row', () => {
    const { container } = render(
      <ChatMessage
        id="m"
        role="user"
        parts={[
          { type: 'file', mediaType: 'image/png', filename: 'a.png', url: 'data:image/png;base64,AAAA' },
          { type: 'text', text: 'What is this?' },
        ]}
      />,
    )
    expect(container.querySelector('[data-slot="file-previews"]')?.querySelectorAll('img')).toHaveLength(1)
    expect(container.querySelector('[data-slot="file-references"]')).toBeNull()
    expect(container.querySelectorAll('.bg-\\[var\\(--mt-bg-user-bubble\\)\\]')).toHaveLength(1)
  })

  it('never loads a remote image URL or renders a link from file parts', () => {
    const { container } = render(
      <ChatMessage
        id="m"
        role="user"
        parts={[
          { type: 'file', mediaType: 'image/png', filename: 'remote.png', url: 'https://example.com/a.png' },
          { type: 'file', mediaType: 'application/pdf', filename: 'report.pdf', url: 'https://example.com/a.pdf' },
        ]}
      />,
    )
    expect(container.querySelector('img[src^="https://"]')).toBeNull()
    expect(container.querySelector('a[href]')).toBeNull()
    expect(container.querySelector('[data-slot="file-references"]')).not.toBeNull()
  })

  it('renders image file parts as previews in a user message', () => {
    render(
      <ChatMessage
        id="m"
        role="user"
        parts={[
          {
            type: 'file',
            mediaType: 'image/png',
            filename: 'shot.png',
            url: 'data:image/png;base64,AAAA',
          },
          { type: 'text', text: 'What is this?' },
        ]}
      />,
    )
    expect(screen.getByRole('img', { name: 'shot.png' })).toBeInTheDocument()
    expect(screen.getByText('What is this?')).toBeInTheDocument()
  })

  it('opens the image preview from a message thumbnail', async () => {
    const user = userEvent.setup()
    render(
      <ChatMessage
        id="m"
        role="user"
        parts={[{ type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'data:image/png;base64,AAAA' }]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Preview shot.png' }))
    expect(await screen.findByRole('dialog', { name: 'Preview shot.png' })).toBeInTheDocument()
  })

  it('never loads a remote file url', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
    const { container } = render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[
          { type: 'file', mediaType: 'image/png', url: 'https://example.com/a.png' },
          { type: 'text', text: 'Done' },
        ]}
      />,
    )
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('a')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('Done')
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

  const planSteps: AiPlanStep[] = [
    { id: 'p1', label: 'Read the brief', status: 'completed' },
    { id: 'p2', label: 'Write the report', status: 'in_progress' },
    { id: 'p3', label: 'Review the diff', status: 'pending' },
  ]

  const report: AiArtifactFile = {
    id: 'report.md',
    name: 'report.md',
    mediaType: 'text/markdown',
    size: 2048,
    diff: { before: 'alpha\nbeta\n', after: 'alpha\nBETA\n' },
  }

  it('renders a plan part with pending in_progress and completed states', () => {
    const { container } = render(
      <ChatMessage id="m" role="assistant" parts={[{ type: 'plan', steps: planSteps }]} />,
    )
    const rows = container.querySelectorAll('[data-mt-plan-step]')
    expect(rows).toHaveLength(3)
    expect(Array.from(rows, (row) => row.getAttribute('data-status'))).toEqual([
      'completed',
      'in_progress',
      'pending',
    ])
    for (const step of planSteps) expect(screen.getByText(step.label)).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()
    expect(screen.getByText('In progress')).toBeInTheDocument()
    expect(screen.getByText('Pending')).toBeInTheDocument()
  })

  it('renders artifact name size and a unified diff', () => {
    const { container } = render(
      <ChatMessage id="m" role="assistant" parts={[{ type: 'artifact', artifacts: [report] }]} />,
    )
    expect(screen.getByText('report.md')).toBeInTheDocument()
    expect(screen.getByText('2 KB')).toBeInTheDocument()
    const diff = container.querySelector('[data-slot="artifact-diff"]')
    expect(diff?.tagName).toBe('PRE')
    expect(diff?.textContent).toContain('@@ -2,1 +2,1 @@')
    expect(diff?.textContent).toContain('-beta')
    expect(diff?.textContent).toContain('+BETA')
  })

  it('calls onOpenArtifact and onDownloadArtifact from explicit buttons', async () => {
    const user = userEvent.setup()
    const onOpenArtifact = vi.fn()
    const onDownloadArtifact = vi.fn()
    render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{ type: 'artifact', artifacts: [report] }]}
        onOpenArtifact={onOpenArtifact}
        onDownloadArtifact={onDownloadArtifact}
      />,
    )
    const open = screen.getByRole('button', { name: 'Open report.md' })
    const download = screen.getByRole('button', { name: 'Download report.md' })
    expect(open).toHaveTextContent('Open')
    expect(download).toHaveTextContent('Download')

    await user.click(open)
    await user.click(download)
    expect(onOpenArtifact).toHaveBeenCalledWith(report)
    expect(onDownloadArtifact).toHaveBeenCalledWith(report)
  })

  it('never loads a url or injects html for artifact content', () => {
    // Extra `url` and html-looking diff text are just data: neither becomes a
    // resource, a link or markup. The card reports the file through callbacks.
    const withUrl = {
      ...report,
      id: 'https://example.com/report.md',
      url: 'https://example.com/report.md',
      diff: {
        before: '<img src=x onerror=alert(1)>',
        after: '<script>alert(1)</script>\n<a href="javascript:alert(1)">x</a>',
      },
    }
    const onOpenArtifact = vi.fn()
    const onDownloadArtifact = vi.fn()
    const { container } = render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[{ type: 'artifact', artifacts: [withUrl] }]}
        onOpenArtifact={onOpenArtifact}
        onDownloadArtifact={onDownloadArtifact}
      />,
    )
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('a')).toBeNull()
    expect(container.querySelector('[src]')).toBeNull()
    expect(container.querySelector('[href]')).toBeNull()
    expect(container.querySelector('[download]')).toBeNull()
    const diff = container.querySelector('[data-slot="artifact-diff"]')
    expect(diff?.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(diff?.textContent).toContain('<script>alert(1)</script>')
    expect(container.innerHTML).toContain('&lt;img')
    expect(screen.getByRole('button', { name: 'Open report.md' })).toBeInTheDocument()
  })

  it('has no a11y violations (plan and artifact parts)', async () => {
    const { container } = render(
      <ChatMessage
        id="m"
        role="assistant"
        parts={[
          { type: 'plan', steps: planSteps },
          { type: 'artifact', artifacts: [report] },
          { type: 'text', text: 'Done.' },
        ]}
        onOpenArtifact={() => {}}
        onDownloadArtifact={() => {}}
      />,
    )
    expect(container.querySelectorAll('[data-mt-plan-step]')).toHaveLength(3)
    expect(container.querySelector('[data-mt-artifact]')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Open report.md' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download report.md' })).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  describe('message actions', () => {
    const expectActionButton = (button: HTMLElement) => {
      expect(button).toHaveAttribute('aria-label')
      expect(button.className).toContain('focus-visible:ring-2')
    }
    const keyboardActivate = async (
      user: ReturnType<typeof userEvent.setup>,
      button: HTMLElement,
    ) => {
      expectActionButton(button)
      expect(button.tabIndex).toBeGreaterThanOrEqual(0)
      button.focus()
      expect(button).toHaveFocus()
      await user.keyboard('{Enter}')
    }

    it('shows no extra action buttons by default', async () => {
      const user = userEvent.setup()
      const writeText = vi.fn().mockResolvedValue(undefined)
      vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
      const assistant = render(<ChatMessage id="a" role="assistant" content="Answer." />)
      const actions = screen.getByRole('group', { name: 'Message actions' })
      expect(within(actions).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
        'Copy',
      ])
      expectActionButton(within(actions).getByRole('button', { name: 'Copy' }))
      // The default Copy button is reachable and activatable from the keyboard.
      await keyboardActivate(user, within(actions).getByRole('button', { name: 'Copy' }))
      expect(writeText).toHaveBeenCalledWith('Answer.')
      for (const name of [
        'Regenerate', 'Edit', 'Save', 'Cancel', 'Good response', 'Bad response',
        'Previous branch', 'Next branch',
      ]) {
        expect(screen.queryByRole('button', { name })).toBeNull()
      }
      expect(assistant.container.querySelector('textarea')).toBeNull()
      assistant.unmount()

      // The default user message keeps exactly the DOM it had before the action bar existed.
      const userMessage = render(<ChatMessage id="u" role="user" content="question" />)
      expect(userMessage.container.innerHTML).toBe(
        '<div data-message-id="u" class="flex flex-col items-end gap-2 motet-animate-fade-in"><div class="max-w-[82%] rounded-[22px] rounded-br-md border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-user-bubble)] px-4 py-2.5 text-left text-[14.5px] leading-relaxed text-[var(--mt-text-primary)]"><span class="whitespace-pre-line">question</span> </div></div>',
      )
    })

    it('calls onRegenerate on assistant only', async () => {
      const user = userEvent.setup()
      const onRegenerate = vi.fn()
      const assistant = render(
        <ChatMessage id="a" role="assistant" content="Answer." onRegenerate={onRegenerate} />,
      )
      const actions = screen.getByRole('group', { name: 'Message actions' })
      expect(within(actions).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
        'Copy', 'Regenerate',
      ])
      await keyboardActivate(user, within(actions).getByRole('button', { name: 'Regenerate' }))
      expect(onRegenerate).toHaveBeenCalledTimes(1)

      assistant.rerender(
        <ChatMessage id="a" role="assistant" content="Answer." streaming onRegenerate={onRegenerate} />,
      )
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      assistant.unmount()

      render(<ChatMessage id="u" role="user" content="question" onRegenerate={onRegenerate} />)
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Regenerate' })).toBeNull()
      expect(onRegenerate).toHaveBeenCalledTimes(1)
    })

    it('edits a user message and reports the saved text', async () => {
      const user = userEvent.setup()
      const onEdit = vi.fn()
      render(<ChatMessage id="u" role="user" content="question" onEdit={onEdit} />)
      await keyboardActivate(user, screen.getByRole('button', { name: 'Edit' }))

      const textarea = screen.getByRole('textbox', { name: 'Edit' })
      expect(textarea.tagName).toBe('TEXTAREA')
      expect(textarea).toHaveValue('question')
      const save = screen.getByRole('button', { name: 'Save' })
      const cancel = screen.getByRole('button', { name: 'Cancel' })
      expectActionButton(save)
      expectActionButton(cancel)
      await user.clear(textarea)
      await user.type(textarea, 'edited question')
      await keyboardActivate(user, save)
      expect(onEdit).toHaveBeenCalledWith('edited question')
      expect(screen.queryByRole('textbox', { name: 'Edit' })).toBeNull()
      // The component reports the text; it never rewrites its own parts.
      expect(screen.getByText('question')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Edit' }))
      await user.clear(screen.getByRole('textbox', { name: 'Edit' }))
      await user.type(screen.getByRole('textbox', { name: 'Edit' }), 'discarded')
      await keyboardActivate(user, screen.getByRole('button', { name: 'Cancel' }))
      expect(onEdit).toHaveBeenCalledTimes(1)
      expect(screen.getByText('question')).toBeInTheDocument()
      expect(screen.queryByText('discarded')).toBeNull()
    })

    it('toggles controlled feedback back to null', async () => {
      const user = userEvent.setup()
      const onFeedback = vi.fn()
      const { rerender } = render(
        <ChatMessage id="a" role="assistant" content="Answer." feedback={null} onFeedback={onFeedback} />,
      )
      const good = screen.getByRole('button', { name: 'Good response' })
      const bad = screen.getByRole('button', { name: 'Bad response' })
      expect(good).toHaveAttribute('aria-pressed', 'false')
      expect(bad).toHaveAttribute('aria-pressed', 'false')
      await keyboardActivate(user, good)
      expect(onFeedback).toHaveBeenLastCalledWith('up')

      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." feedback="up" onFeedback={onFeedback} />,
      )
      expect(good).toHaveAttribute('aria-pressed', 'true')
      await keyboardActivate(user, good)
      expect(onFeedback).toHaveBeenLastCalledWith(null)

      // Bad response is keyboard-reachable too, and reports the other value.
      await keyboardActivate(user, bad)
      expect(onFeedback).toHaveBeenLastCalledWith('down')

      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." feedback="down" onFeedback={onFeedback} />,
      )
      expect(good).toHaveAttribute('aria-pressed', 'false')
      expect(bad).toHaveAttribute('aria-pressed', 'true')
      await keyboardActivate(user, good)
      expect(onFeedback).toHaveBeenLastCalledWith('up')

      // Controlled feedback without a callback must not look clickable.
      rerender(<ChatMessage id="a" role="assistant" content="Answer." feedback="up" />)
      expect(screen.queryByRole('button', { name: 'Good response' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Bad response' })).toBeNull()
      // Feedback is assistant-only, even when both props are supplied.
      rerender(
        <ChatMessage id="u" role="user" content="question" feedback="up" onFeedback={onFeedback} />,
      )
      expect(screen.queryByRole('button', { name: 'Good response' })).toBeNull()
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
    })

    it('disables branch buttons at both ends and calls onNavigate', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const { rerender } = render(
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          branch={{ index: 1, count: 3, onNavigate }}
        />,
      )
      const actions = screen.getByRole('group', { name: 'Message actions' })
      expect(within(actions).getByText('‹ 2/3 ›')).toBeInTheDocument()
      const previous = within(actions).getByRole('button', { name: 'Previous branch' })
      const next = within(actions).getByRole('button', { name: 'Next branch' })
      expectActionButton(previous)
      expectActionButton(next)
      await keyboardActivate(user, next)
      expect(onNavigate).toHaveBeenLastCalledWith('next')
      await keyboardActivate(user, previous)
      expect(onNavigate).toHaveBeenLastCalledWith('previous')

      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." branch={{ index: 0, count: 3, onNavigate }} />,
      )
      expect(screen.getByText('‹ 1/3 ›')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Previous branch' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Next branch' })).not.toBeDisabled()
      await keyboardActivate(user, screen.getByRole('button', { name: 'Next branch' }))
      expect(onNavigate).toHaveBeenLastCalledWith('next')

      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." branch={{ index: 2, count: 3, onNavigate }} />,
      )
      expect(screen.getByText('‹ 3/3 ›')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Next branch' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Previous branch' })).not.toBeDisabled()

      // A branch without a navigation callback has no clickable controls.
      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." branch={{ index: 1, count: 3 }} />,
      )
      expect(screen.getByRole('button', { name: 'Previous branch' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Next branch' })).toBeDisabled()

      // Out-of-range indexes, single branches and counts <= 1 show neither
      // controls nor a wrong count; the rest of the action bar survives.
      for (const branch of [
        { index: 5, count: 3, onNavigate },
        { index: -1, count: 3, onNavigate },
        { index: 0, count: 1, onNavigate },
        { index: 0, count: 0, onNavigate },
        { index: 0, count: -2, onNavigate },
      ]) {
        rerender(<ChatMessage id="a" role="assistant" content="Answer." branch={branch} />)
        expect(screen.queryByRole('button', { name: 'Previous branch' })).toBeNull()
        expect(screen.queryByRole('button', { name: 'Next branch' })).toBeNull()
        expect(screen.queryByText(/‹/)).toBeNull()
        expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
      }
      rerender(
        <ChatMessage id="u" role="user" content="question" branch={{ index: 1, count: 3, onNavigate }} />,
      )
      expect(screen.queryByRole('button', { name: 'Previous branch' })).toBeNull()
      expect(screen.queryByText(/‹/)).toBeNull()
    })

    it('appends custom actions', async () => {
      const user = userEvent.setup()
      const onShare = vi.fn()
      const custom = (
        <button
          type="button"
          aria-label="Share"
          onClick={onShare}
          className="focus-visible:ring-2"
        >
          Share
        </button>
      )
      const { rerender } = render(
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          actions={custom}
          onRegenerate={() => {}}
        />,
      )
      const buttons = within(screen.getByRole('group', { name: 'Message actions' })).getAllByRole('button')
      expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Copy', 'Regenerate', 'Share'])
      await keyboardActivate(user, buttons[2])
      expect(onShare).toHaveBeenCalledTimes(1)

      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." streaming actions={custom} />,
      )
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Share' })).toBeNull()

      // Both roles support custom actions, appended after the default buttons.
      rerender(<ChatMessage id="u" role="user" content="question" actions={custom} />)
      const userActions = screen.getByRole('group', { name: 'Message actions' })
      expect(within(userActions).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
        'Share',
      ])
      expect(screen.getByText('question')).toBeInTheDocument()
      await keyboardActivate(user, within(userActions).getByRole('button', { name: 'Share' }))
      expect(onShare).toHaveBeenCalledTimes(2)
    })

    it('localizes action labels with actionLabels', async () => {
      const user = userEvent.setup()
      vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({
        writeText: vi.fn().mockResolvedValue(undefined),
      } as unknown as Clipboard)
      const onFeedback = vi.fn()
      const labels = {
        copy: '复制',
        copied: '已复制',
        regenerate: '重新生成',
        goodResponse: '赞',
        badResponse: '踩',
        previousBranch: '上一个分支',
        nextBranch: '下一个分支',
      }
      const assistant = render(
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          actionLabels={labels}
          onRegenerate={() => {}}
          feedback={null}
          onFeedback={onFeedback}
          branch={{ index: 1, count: 3, onNavigate: () => {} }}
        />,
      )
      for (const name of ['复制', '重新生成', '赞', '踩', '上一个分支', '下一个分支']) {
        expectActionButton(screen.getByRole('button', { name }))
      }
      expect(screen.getByRole('button', { name: '复制' })).toHaveAttribute('title', '复制')
      await keyboardActivate(user, screen.getByRole('button', { name: '赞' }))
      expect(onFeedback).toHaveBeenCalledWith('up')
      await user.click(screen.getByRole('button', { name: '复制' }))
      expect(await screen.findByRole('button', { name: '已复制' })).toBeInTheDocument()
      expect(await axe(assistant.container)).toHaveNoViolations()
      assistant.unmount()

      render(
        <ChatMessage
          id="u"
          role="user"
          content="question"
          onEdit={() => {}}
          actionLabels={{ edit: '编辑', save: '保存', cancel: '取消' }}
        />,
      )
      await keyboardActivate(user, screen.getByRole('button', { name: '编辑' }))
      expect(screen.getByRole('textbox', { name: '编辑' })).toHaveValue('question')
      expectActionButton(screen.getByRole('button', { name: '保存' }))
      expectActionButton(screen.getByRole('button', { name: '取消' }))
    })

    it('hides the editor while streaming', async () => {
      const user = userEvent.setup()
      const onEdit = vi.fn()
      const { rerender } = render(
        <ChatMessage id="u" role="user" content="question" onEdit={onEdit} />,
      )
      await user.click(screen.getByRole('button', { name: 'Edit' }))
      const textarea = screen.getByRole('textbox', { name: 'Edit' })
      await user.clear(textarea)
      await user.type(textarea, 'in progress')
      expect(textarea).toHaveValue('in progress')

      rerender(<ChatMessage id="u" role="user" content="question" onEdit={onEdit} streaming />)
      expect(screen.queryByRole('textbox', { name: 'Edit' })).toBeNull()
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      expect(screen.getByText('question')).toBeInTheDocument()

      // The gate only hides the editor; the local draft survives a streaming period.
      rerender(<ChatMessage id="u" role="user" content="question" onEdit={onEdit} />)
      expect(screen.getByRole('textbox', { name: 'Edit' })).toHaveValue('in progress')
    })

    it('clears a stale draft when error clears', async () => {
      const user = userEvent.setup()
      const onEdit = vi.fn()
      const { rerender } = render(
        <ChatMessage id="u" role="user" content="question" onEdit={onEdit} />,
      )
      await user.click(screen.getByRole('button', { name: 'Edit' }))
      await user.clear(screen.getByRole('textbox', { name: 'Edit' }))
      await user.type(screen.getByRole('textbox', { name: 'Edit' }), 'stale draft')

      rerender(
        <ChatMessage
          id="u"
          role="user"
          content="question"
          onEdit={onEdit}
          error={{ message: 'Send failed' }}
        />,
      )
      expect(screen.getByText('Send failed')).toBeInTheDocument()
      expect(screen.queryByRole('textbox', { name: 'Edit' })).toBeNull()

      // An error period ends the edit: no stale textarea or draft comes back.
      rerender(<ChatMessage id="u" role="user" content="question" onEdit={onEdit} />)
      expect(screen.queryByRole('textbox', { name: 'Edit' })).toBeNull()
      expect(screen.queryByText('stale draft')).toBeNull()
      expect(screen.getByText('question')).toBeInTheDocument()
      expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Edit' }))
      expect(screen.getByRole('textbox', { name: 'Edit' })).toHaveValue('question')
      await keyboardActivate(user, screen.getByRole('button', { name: 'Save' }))
      expect(onEdit).toHaveBeenCalledWith('question')
    })

    it('edits the exact text shown for multiple text parts', async () => {
      const user = userEvent.setup()
      const onEdit = vi.fn()
      const parts: ChatMessagePart[] = [
        { type: 'text', text: 'One' },
        { type: 'text', text: 'Two' },
      ]
      const { container } = render(<ChatMessage id="u" role="user" parts={parts} onEdit={onEdit} />)
      const bubble = container.querySelector('.bg-\\[var\\(--mt-bg-user-bubble\\)\\]')
      expect(bubble?.textContent?.trim()).toBe('One Two')

      await user.click(screen.getByRole('button', { name: 'Edit' }))
      expect(screen.getByRole('textbox', { name: 'Edit' })).toHaveValue('One Two')
      await keyboardActivate(user, screen.getByRole('button', { name: 'Save' }))
      expect(onEdit).toHaveBeenCalledWith('One Two')
    })

    it('keeps the draft when a fresh equal-content parts array arrives', async () => {
      const user = userEvent.setup()
      const onEdit = vi.fn()
      const freshParts = (): ChatMessagePart[] => [
        { type: 'text', text: 'One' },
        { type: 'text', text: 'Two' },
      ]
      const { rerender } = render(
        <ChatMessage id="u" role="user" parts={freshParts()} onEdit={onEdit} />,
      )
      await user.click(screen.getByRole('button', { name: 'Edit' }))
      const textarea = screen.getByRole('textbox', { name: 'Edit' })
      await user.clear(textarea)
      await user.type(textarea, 'half-written')

      // A host may compute parts on every render (composer typing, timers): a
      // new array with the same content must not end the local edit.
      rerender(<ChatMessage id="u" role="user" parts={freshParts()} onEdit={onEdit} />)
      expect(screen.getByRole('textbox', { name: 'Edit' })).toHaveValue('half-written')
      rerender(<ChatMessage id="u" role="user" parts={freshParts()} onEdit={onEdit} />)
      expect(screen.getByRole('textbox', { name: 'Edit' })).toHaveValue('half-written')

      await keyboardActivate(user, screen.getByRole('button', { name: 'Save' }))
      expect(onEdit).toHaveBeenCalledWith('half-written')
    })

    it('default DOM stays unchanged', async () => {
      const user = userEvent.setup()
      const dom: Record<string, string> = {}

      const plainUser = render(<ChatMessage id="u" role="user" content="question" />)
      dom.defaultUser = plainUser.container.innerHTML
      plainUser.unmount()

      const plainAssistant = render(<ChatMessage id="a" role="assistant" content="Answer." />)
      dom.defaultAssistant = plainAssistant.container.innerHTML
      plainAssistant.unmount()

      const editing = render(<ChatMessage id="u" role="user" content="question" onEdit={() => {}} />)
      await user.click(screen.getByRole('button', { name: 'Edit' }))
      dom.openEditor = editing.container.innerHTML
      editing.unmount()

      const userError = render(
        <ChatMessage id="u" role="user" content="question" error={{ message: 'Send failed' }} />,
      )
      dom.userError = userError.container.innerHTML
      userError.unmount()

      const assistantError = render(
        <ChatMessage id="a" role="assistant" content="Answer." error={{ message: 'Generation failed' }} />,
      )
      dom.assistantError = assistantError.container.innerHTML
      assistantError.unmount()

      expect(dom).toMatchInlineSnapshot(`
        {
          "assistantError": "<div data-message-id="a" class="flex items-start gap-3.5 motet-animate-fade-in"><div class="flex-1 min-w-0 flex flex-col gap-3"><div class="text-[14.5px] leading-[1.72] text-[var(--mt-text-primary)]"><div class="motet-markdown"><p>Answer.</p></div></div><div data-slot="message-error" role="alert" class="flex w-fit max-w-full items-center gap-2 text-xs text-[var(--mt-status-danger)]"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-exclamation-point lucide-alert-circle lucide-circle-alert h-3.5 w-3.5 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" x2="12" y1="8" y2="12"></line><line x1="12" x2="12.01" y1="16" y2="16"></line></svg><span class="shrink-0 font-medium">Error</span><span class="min-w-0 text-[var(--mt-text-secondary)]">Generation failed</span></div></div></div>",
          "defaultAssistant": "<div data-message-id="a" class="flex items-start gap-3.5 motet-animate-fade-in"><div class="flex-1 min-w-0 flex flex-col gap-3"><div class="text-[14.5px] leading-[1.72] text-[var(--mt-text-primary)]"><div class="motet-markdown"><p>Answer.</p></div></div><div role="group" aria-label="Message actions" class="-ml-1.5 flex items-center gap-0.5 pt-0.5 text-[var(--mt-text-tertiary)]"><button type="button" title="Copy" aria-label="Copy" class="inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"><span aria-hidden="true" class="inline-flex"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-copy h-3.5 w-3.5" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path></svg></span></button></div></div></div>",
          "defaultUser": "<div data-message-id="u" class="flex flex-col items-end gap-2 motet-animate-fade-in"><div class="max-w-[82%] rounded-[22px] rounded-br-md border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-user-bubble)] px-4 py-2.5 text-left text-[14.5px] leading-relaxed text-[var(--mt-text-primary)]"><span class="whitespace-pre-line">question</span> </div></div>",
          "openEditor": "<div data-message-id="u" class="flex flex-col items-end gap-2 motet-animate-fade-in"><div class="flex w-full max-w-[82%] flex-col items-end gap-2" data-slot="message-editor"><textarea aria-label="Edit" rows="3" class="w-full resize-y rounded-[22px] rounded-br-md border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-4 py-2.5 text-left text-[14.5px] leading-relaxed text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]">question</textarea><div role="group" aria-label="Message actions" class="flex items-center gap-1 text-[var(--mt-text-tertiary)]"><button type="button" aria-label="Save" title="Save" class="inline-flex h-7 items-center rounded-lg px-2 text-xs transition-colors cursor-pointer hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]">Save</button><button type="button" aria-label="Cancel" title="Cancel" class="inline-flex h-7 items-center rounded-lg px-2 text-xs transition-colors cursor-pointer hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]">Cancel</button></div></div></div>",
          "userError": "<div data-message-id="u" class="flex flex-col items-end gap-2 motet-animate-fade-in"><div class="max-w-[82%] rounded-[22px] rounded-br-md border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-user-bubble)] px-4 py-2.5 text-left text-[14.5px] leading-relaxed text-[var(--mt-text-primary)]"><span class="whitespace-pre-line">question</span> </div><div data-slot="message-error" role="alert" class="flex w-fit max-w-full items-center gap-2 text-xs text-[var(--mt-status-danger)]"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-exclamation-point lucide-alert-circle lucide-circle-alert h-3.5 w-3.5 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" x2="12" y1="8" y2="12"></line><line x1="12" x2="12.01" y1="16" y2="16"></line></svg><span class="shrink-0 font-medium">Error</span><span class="min-w-0 text-[var(--mt-text-secondary)]">Send failed</span></div></div>",
        }
      `)
    })
  })

  describe('message error state', () => {
    it('renders an error with a retry callback for both roles', async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()
      for (const [index, role] of (['assistant', 'user'] as const).entries()) {
        const { container, unmount } = render(
          <ChatMessage
            id="m"
            role={role}
            content="Message."
            error={{ message: 'Request timed out', onRetry }}
          />,
        )
        const row = container.querySelector('[data-slot="message-error"]')!
        expect(row).toHaveAttribute('role', 'alert')
        expect(row).toHaveTextContent('Request timed out')
        // The status is readable text, not colour alone.
        expect(row.textContent).toContain('Error')
        expect(row.className).toContain('--mt-status-danger')
        expect(screen.getByText('Message.')).toBeInTheDocument()

        const retry = screen.getByRole('button', { name: 'Retry' })
        expect(retry).toHaveAttribute('type', 'button')
        expect(retry).toHaveAttribute('title', 'Retry')
        expect(retry.className).toContain('focus-visible:ring-2')
        retry.focus()
        expect(retry).toHaveFocus()
        await user.keyboard('{Enter}')
        expect(onRetry).toHaveBeenCalledTimes(index + 1)
        expect(await axe(container)).toHaveNoViolations()
        unmount()
      }

      // An error without a callback renders no Retry; no error keeps the default DOM.
      const plain = render(
        <ChatMessage id="m" role="assistant" content="Message." error={{ message: 'Failed' }} />,
      )
      expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()
      expect(plain.container.querySelector('[data-slot="message-error"]')).not.toBeNull()
      plain.rerender(<ChatMessage id="m" role="assistant" content="Message." />)
      expect(plain.container.querySelector('[data-slot="message-error"]')).toBeNull()
      expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
    })

    it('hides the action bar and custom actions while error is set', async () => {
      const user = userEvent.setup()
      const custom = <button type="button" aria-label="Share">Share</button>
      const onEdit = vi.fn()
      const { rerender } = render(
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          actions={custom}
          onRegenerate={() => {}}
          error={{ message: 'Generation failed' }}
        />,
      )
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Share' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
      expect(screen.getByText('Generation failed')).toBeInTheDocument()

      // Removing the error restores the assistant bar and its custom actions.
      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." actions={custom} onRegenerate={() => {}} />,
      )
      expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()

      // The user editor/actions group is hidden too, even if editing was open.
      rerender(<ChatMessage id="u" role="user" content="question" actions={custom} onEdit={onEdit} />)
      await user.click(screen.getByRole('button', { name: 'Edit' }))
      expect(screen.getByRole('textbox', { name: 'Edit' })).toBeInTheDocument()
      rerender(
        <ChatMessage
          id="u"
          role="user"
          content="question"
          actions={custom}
          onEdit={onEdit}
          error={{ message: 'Send failed' }}
        />,
      )
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      expect(screen.queryByRole('textbox', { name: 'Edit' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Share' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
      expect(screen.getByText('question')).toBeInTheDocument()
      expect(screen.getByText('Send failed')).toBeInTheDocument()

      // The streaming gate stays intact: no bars, but the error row is still readable.
      rerender(
        <ChatMessage
          id="u"
          role="user"
          content="question"
          actions={custom}
          onEdit={onEdit}
          error={{ message: 'Send failed' }}
          streaming
        />,
      )
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      expect(screen.getByText('Send failed')).toBeInTheDocument()
      rerender(
        <ChatMessage id="a" role="assistant" content="Answer." actions={custom} streaming />,
      )
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
    })

    it('localizes the retry label with errorLabels', async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()
      const { container, rerender } = render(
        <ChatMessage
          id="m"
          role="user"
          content="question"
          error={{ message: '发送失败', onRetry }}
          errorLabels={{ retry: '重试' }}
        />,
      )
      const retry = screen.getByRole('button', { name: '重试' })
      expect(retry).toHaveTextContent('重试')
      expect(retry).toHaveAttribute('title', '重试')
      await user.click(retry)
      expect(onRetry).toHaveBeenCalledTimes(1)
      expect(await axe(container)).toHaveNoViolations()

      // A non-string label is visible, but `aria-label` needs a string.
      rerender(
        <ChatMessage
          id="m"
          role="user"
          content="question"
          error={{ message: '发送失败', onRetry }}
          errorLabels={{ retry: <span>重试</span> }}
        />,
      )
      const localized = screen.getByRole('button', { name: 'Retry' })
      expect(localized).toHaveTextContent('重试')
      expect(localized).toHaveAttribute('aria-label', 'Retry')
    })
  })

  describe('interjection parts', () => {
    const delivered: ChatMessagePart = {
      type: 'interjection',
      id: 's1',
      text: 'Actually, check the tests first.',
      state: 'delivered',
    }

    it('renders an interjection as a right-aligned user-style bubble with its state', () => {
      const { container } = render(
        <ChatMessage id="m" role="assistant" parts={[delivered, { type: 'text', text: 'Done.' }]} />,
      )
      const bubble = container.querySelector('[data-mt-interjection-state]')
      expect(bubble).not.toBeNull()
      expect(bubble).toHaveAttribute('data-mt-interjection-state', 'delivered')
      expect(bubble).toHaveTextContent('Actually, check the tests first.')
      // Same bubble tokens as a user turn.
      expect(bubble?.className).toContain('bg-[var(--mt-bg-user-bubble)]')
      expect(bubble?.className).toContain('rounded-[22px]')
      expect(bubble?.className).toContain('rounded-br-md')
      expect(bubble?.className).toContain('border-[var(--mt-border-subtle)]')
      expect(bubble?.parentElement?.className).toContain('justify-end')
      expect(before(bubble as Element, screen.getByText('Done.'))).toBe(true)
    })

    it('exposes the queued state', () => {
      const { container } = render(
        <ChatMessage id="m" role="assistant" parts={[{ ...delivered, state: 'queued' }]} />,
      )
      expect(container.querySelector('[data-mt-interjection-state]')).toHaveAttribute(
        'data-mt-interjection-state',
        'queued',
      )
    })

    it('renders interjection text as plain text without injecting HTML or Markdown', () => {
      const { container } = render(
        <ChatMessage
          id="m"
          role="assistant"
          parts={[
            { ...delivered, text: '<img src=x onerror=alert(1)>\n<script>alert(2)</script>\n**bold**' },
          ]}
        />,
      )
      const bubble = container.querySelector('[data-mt-interjection-state]')
      expect(container.querySelector('img')).toBeNull()
      expect(container.querySelector('script')).toBeNull()
      expect(bubble?.querySelector('strong')).toBeNull()
      expect(container.innerHTML).toContain('&lt;img')
      expect(bubble?.textContent).toContain('<script>alert(2)</script>')
      expect(bubble?.textContent).toContain('**bold**')
      expect(bubble?.className).toContain('whitespace-pre-line')
    })

    it('keeps interjections visible while streaming and holds back the action bar', () => {
      const { container } = render(
        <ChatMessage
          id="m"
          role="assistant"
          streaming
          parts={[delivered, { type: 'text', text: 'Working' }]}
        />,
      )
      expect(container.querySelector('[data-mt-interjection-state]')).not.toBeNull()
      expect(screen.getByText('Actually, check the tests first.')).toBeInTheDocument()
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
    })

    it('renders no action bar for an interjection-only reply and excludes it from Copy', async () => {
      const user = userEvent.setup()
      const writeText = vi.fn().mockResolvedValue(undefined)
      vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard)
      const { rerender } = render(<ChatMessage id="m" role="assistant" parts={[delivered]} />)
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      rerender(
        <ChatMessage id="m" role="assistant" parts={[delivered, { type: 'text', text: 'Done.' }]} />,
      )
      await user.click(screen.getByRole('button', { name: 'Copy' }))
      expect(writeText).toHaveBeenCalledWith('Done.')
    })

    it('has no a11y violations (interjection part)', async () => {
      const { container } = render(
        <ChatMessage
          id="m"
          role="assistant"
          parts={[
            delivered,
            { type: 'interjection', id: 's2', text: 'Queued note', state: 'queued' },
            { type: 'text', text: 'Done.' },
          ]}
        />,
      )
      expect(await axe(container)).toHaveNoViolations()
    })
  })
})

describe('provider labels', () => {
  const providerLabels: MotetLabels = {
    copy: '复制',
    copied: '已复制',
    regenerate: '重新生成',
    edit: '编辑',
    save: '保存',
    cancel: '取消',
    goodResponse: '赞',
    badResponse: '踩',
    previousBranch: '上一个分支',
    nextBranch: '下一个分支',
    error: '错误',
    retry: '重试',
    sources: '来源',
  }

  it('uses provider labels for message actions and error text', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({
      writeText: vi.fn().mockResolvedValue(undefined),
    } as unknown as Clipboard)
    const { container, rerender } = render(
      <MotetProvider labels={providerLabels}>
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          onRegenerate={() => {}}
          feedback={null}
          onFeedback={() => {}}
          branch={{ index: 1, count: 3, onNavigate: () => {} }}
        />
      </MotetProvider>,
    )
    expect(
      within(screen.getByRole('group', { name: 'Message actions' }))
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['复制', '重新生成', '赞', '踩', '上一个分支', '下一个分支'])
    await user.click(screen.getByRole('button', { name: '复制' }))
    expect(await screen.findByRole('button', { name: '已复制' })).toBeInTheDocument()

    // The user editor reads the same context for Edit / Save / Cancel.
    rerender(
      <MotetProvider labels={providerLabels}>
        <ChatMessage id="u" role="user" content="question" onEdit={() => {}} />
      </MotetProvider>,
    )
    await user.click(screen.getByRole('button', { name: '编辑' }))
    expect(screen.getByRole('textbox', { name: '编辑' })).toHaveValue('question')
    expect(screen.getByRole('button', { name: '保存' })).toHaveTextContent('保存')
    expect(screen.getByRole('button', { name: '取消' })).toHaveTextContent('取消')

    // The "Error" prefix and Retry label / aria-label.
    rerender(
      <MotetProvider labels={providerLabels}>
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          error={{ message: '发送失败', onRetry: () => {} }}
        />
      </MotetProvider>,
    )
    expect(container.querySelector('[data-slot="message-error"]')).toHaveTextContent('错误')
    expect(screen.getByRole('button', { name: '重试' })).toHaveAttribute('title', '重试')

    // The Sources dialog aria-label.
    rerender(
      <MotetProvider labels={providerLabels}>
        <ChatMessage
          id="a"
          role="assistant"
          parts={[{ type: 'sources', sources: [{ id: '1', title: 'Docs', url: 'https://example.com' }] }]}
        />
      </MotetProvider>,
    )
    await user.click(screen.getByRole('button', { name: /1 source/ }))
    expect(screen.getByRole('dialog', { name: '来源' })).toBeInTheDocument()
  })

  it('per-component label props override provider labels', async () => {
    const { container, rerender, unmount } = render(
      <MotetProvider labels={providerLabels}>
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          onRegenerate={() => {}}
          feedback={null}
          onFeedback={() => {}}
          actionLabels={{ copy: 'Copy action', regenerate: 'Redo' }}
        />
      </MotetProvider>,
    )
    expect(
      within(screen.getByRole('group', { name: 'Message actions' }))
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Copy action', 'Redo', '赞', '踩'])

    rerender(
      <MotetProvider labels={providerLabels}>
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          error={{ message: '发送失败', onRetry: () => {} }}
          errorLabels={{ retry: '再试' }}
        />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '再试' })).toHaveAttribute('title', '再试')
    expect(container.querySelector('[data-slot="message-error"]')).toHaveTextContent('错误')

    // processLabels stay the per-component override for the timeline.
    rerender(
      <MotetProvider labels={providerLabels}>
        <ChatMessage
          id="a"
          role="assistant"
          parts={[runningProcess]}
          processLabels={{ running: '处理中' }}
        />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: /处理中/ })).toBeInTheDocument()
    unmount()

    // A partial labels object leaves every omitted key at its English default.
    render(
      <MotetProvider labels={{ copy: '复制' }}>
        <ChatMessage id="b" role="assistant" content="Answer." onRegenerate={() => {}} />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '复制' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Regenerate' })).toHaveAttribute('title', 'Regenerate')
  })

  it('non-string label keeps the English aria-label', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <MotetProvider labels={{ copy: <strong>复制</strong> }}>
        <ChatMessage id="a" role="assistant" content="Answer." />
      </MotetProvider>,
    )
    const copy = screen.getByRole('button', { name: 'Copy' })
    expect(copy).toHaveAttribute('title', 'Copy')
    expect(copy.querySelector('svg.lucide-copy')).not.toBeNull()

    rerender(
      <MotetProvider labels={{ error: <b>错误</b>, retry: <span>重试</span> }}>
        <ChatMessage
          id="a"
          role="assistant"
          content="Answer."
          error={{ message: '发送失败', onRetry: () => {} }}
        />
      </MotetProvider>,
    )
    const retry = screen.getByRole('button', { name: 'Retry' })
    expect(retry).toHaveTextContent('重试')
    expect(retry).toHaveAttribute('aria-label', 'Retry')
    const row = document.querySelector('[data-slot="message-error"]')
    expect(row?.querySelector('span.font-medium')?.textContent).toBe('错误')

    rerender(
      <MotetProvider labels={{ sources: <em>来源</em> }}>
        <ChatMessage
          id="a"
          role="assistant"
          parts={[{ type: 'sources', sources: [{ id: '1', title: 'Docs', url: 'https://example.com' }] }]}
        />
      </MotetProvider>,
    )
    await user.click(screen.getByRole('button', { name: /1 source/ }))
    expect(screen.getByRole('dialog', { name: 'Sources' })).toBeInTheDocument()
  })
})
