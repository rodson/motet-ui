import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { ProcessTimeline, type ProcessStep } from '@/components/ai/process-timeline'

const steps: ProcessStep[] = [
  { id: 'a', kind: 'thinking', label: 'Thought: check the docs', detail: 'The docs say to pass parts.' },
  { id: 'b', kind: 'search', label: 'Searched the web: motet-ui' },
  { id: 'c', kind: 'note', label: 'Looking it up.' },
]

describe('ProcessTimeline', () => {
  it('formats the done label with the duration only', () => {
    render(<ProcessTimeline status="done" durationSeconds={47} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Worked for 47s')
    expect(screen.getByRole('button').textContent).not.toMatch(/steps?/)
  })

  it('formats fractional durations with one decimal', () => {
    render(<ProcessTimeline status="done" durationSeconds={4.62} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Worked for 4.6s')
    expect(screen.getByRole('button').textContent).not.toMatch(/steps?/)
  })

  it('claims no duration when it is unknown', () => {
    render(<ProcessTimeline status="done" durationSeconds={null} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Done')
    expect(screen.getByRole('button').textContent).not.toMatch(/Worked for|steps?/)
  })

  it('claims no duration when it is not a finite number', () => {
    const { rerender } = render(<ProcessTimeline status="done" durationSeconds={Number.NaN} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Done')
    expect(screen.getByRole('button').textContent).not.toMatch(/Worked for|NaN/)
    rerender(<ProcessTimeline status="done" durationSeconds={Number.POSITIVE_INFINITY} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Done')
    expect(screen.getByRole('button').textContent).not.toMatch(/Worked for|Infinity/)
    rerender(<ProcessTimeline status="done" durationSeconds={Number.NEGATIVE_INFINITY} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Done')
  })

  it('claims no duration when it is negative', () => {
    render(<ProcessTimeline status="done" durationSeconds={-3} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Done')
    expect(screen.getByRole('button').textContent).not.toMatch(/Worked for|-3/)
  })

  it('shows a zero duration', () => {
    render(<ProcessTimeline status="done" durationSeconds={0} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Worked for 0s')
  })

  it('shows the shimmering default label while running', () => {
    render(<ProcessTimeline status="running" durationSeconds={null} steps={steps} />)
    expect(screen.getByText('Working…')).toHaveClass('motet-text-shimmer')
  })

  it('keeps the running spinner and shimmer', () => {
    render(<ProcessTimeline status="running" durationSeconds={null} steps={steps} />)
    const header = screen.getAllByRole('button')[0]!
    expect(header.querySelector('svg.animate-spin')).not.toBeNull()
    expect(header.querySelector('.motet-text-shimmer')).not.toBeNull()
  })

  it('keeps the collapse chevron next to the label', () => {
    render(
      <div className="motet">
        <ProcessTimeline status="done" durationSeconds={null} steps={steps} />
      </div>,
    )
    const header = screen.getByRole('button')
    const label = screen.getByText('Done')
    const chevron = header.querySelector('svg')

    // jsdom has no layout, so assert the two things that decide the gap:
    // no space-between push, and the chevron shares the label's flex group.
    expect(getComputedStyle(header).justifyContent).not.toBe('space-between')
    expect(chevron).not.toBeNull()
    expect(chevron!.parentElement).toBe(label.parentElement)
  })

  it('hovers with a text colour instead of a background on the header', () => {
    render(
      <div className="motet">
        <ProcessTimeline status="done" durationSeconds={null} steps={steps} />
      </div>,
    )
    const header = screen.getByRole('button')
    const label = screen.getByText('Done')
    const chevron = header.querySelector('svg')

    // jsdom does not apply :hover, so assert the class pair that decides which
    // rule fires: no background hover, and a group-hover colour on both cues.
    expect(header.className).not.toMatch(/hover:bg-/)
    expect(header).toHaveClass('group')
    expect(label).toHaveClass('group-hover:text-[var(--mt-text-primary)]')
    expect(chevron).toHaveClass('group-hover:text-[var(--mt-text-primary)]')
  })

  it('hovers step rows with a text colour instead of a background', () => {
    render(
      <div className="motet">
        <ProcessTimeline status="done" durationSeconds={1} steps={steps} defaultOpen />
      </div>,
    )
    const row = screen.getByRole('button', { name: /Thought: check the docs/ })
    const icons = row.querySelectorAll('svg')

    // jsdom does not apply :hover, so assert the class pair that decides which
    // rule fires: no background hover, and a group-hover colour on both cues.
    expect(row.className).not.toMatch(/hover:bg-/)
    expect(row).toHaveClass('group')
    expect(within(row).getByText('Thought: check the docs')).toHaveClass(
      'group-hover:text-[var(--mt-text-primary)]',
    )
    expect(icons[icons.length - 1]).toHaveClass('group-hover:text-[var(--mt-text-primary)]')
  })

  it('supports custom labels', () => {
    const formatDoneLabel = vi.fn(
      ({ stepCount }: { durationSeconds: number | null; stepCount: number }) => `${stepCount} 步`,
    )
    const { rerender } = render(
      <ProcessTimeline status="done" durationSeconds={3} steps={steps} runningLabel="处理中…" formatDoneLabel={formatDoneLabel} />,
    )
    expect(formatDoneLabel).toHaveBeenCalledWith({ durationSeconds: 3, stepCount: 3 })
    expect(screen.getByText('3 步')).toBeInTheDocument()
    rerender(
      <ProcessTimeline status="running" durationSeconds={null} steps={steps} runningLabel="处理中…" formatDoneLabel={formatDoneLabel} />,
    )
    expect(screen.getByText('处理中…')).toBeInTheDocument()
  })

  it('toggles with Enter and wires aria-expanded / aria-controls', async () => {
    const user = userEvent.setup()
    render(<ProcessTimeline status="done" durationSeconds={1} steps={steps} />)
    const header = screen.getByRole('button', { name: /Worked for 1s/ })
    expect(header).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Searched the web: motet-ui')).toBeNull()
    header.focus()
    await user.keyboard('{Enter}')
    expect(header).toHaveAttribute('aria-expanded', 'true')
    const region = document.getElementById(header.getAttribute('aria-controls')!)
    expect(region).toHaveTextContent('Searched the web: motet-ui')
    expect(region).toHaveTextContent('Looking it up.')
    expect(region?.querySelectorAll('li')).toHaveLength(3)
    await user.keyboard('{Enter}')
    expect(header).toHaveAttribute('aria-expanded', 'false')
  })

  it('starts open while running and closed when it mounts done', () => {
    const { unmount } = render(<ProcessTimeline status="running" durationSeconds={null} steps={steps} />)
    expect(screen.getByRole('button', { name: /Working/ })).toHaveAttribute('aria-expanded', 'true')
    unmount()
    render(<ProcessTimeline status="done" durationSeconds={1} steps={steps} />)
    expect(screen.getByRole('button', { name: /Worked for 1s/ })).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes itself when the turn finishes and nobody touched it', () => {
    const { rerender } = render(<ProcessTimeline status="running" durationSeconds={null} steps={steps} />)
    rerender(<ProcessTimeline status="done" durationSeconds={12} steps={steps} />)
    expect(screen.getByRole('button', { name: /Worked for 12s/ })).toHaveAttribute('aria-expanded', 'false')
  })

  it('stays open when the reader opened it mid-stream', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <ProcessTimeline status="running" durationSeconds={null} steps={steps} defaultOpen={false} />,
    )
    await user.click(screen.getByRole('button', { name: /Working/ }))
    rerender(<ProcessTimeline status="done" durationSeconds={12} steps={steps} />)
    expect(screen.getByRole('button', { name: /Worked for 12s/ })).toHaveAttribute('aria-expanded', 'true')
  })

  it('works controlled and never changes open by itself', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <ProcessTimeline status="running" durationSeconds={null} steps={steps} open={false} onOpenChange={onOpenChange} />,
    )
    await user.click(screen.getByRole('button', { name: /Working/ }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button', { name: /Working/ })).toHaveAttribute('aria-expanded', 'false')
    rerender(
      <ProcessTimeline status="done" durationSeconds={12} steps={steps} open={false} onOpenChange={onOpenChange} />,
    )
    expect(onOpenChange).toHaveBeenCalledTimes(1)
  })

  it('expands a row that has a detail, and leaves the others alone', async () => {
    const user = userEvent.setup()
    render(<ProcessTimeline status="done" durationSeconds={1} steps={steps} defaultOpen />)
    const row = screen.getByRole('button', { name: /Thought: check the docs/ })
    expect(row).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('The docs say to pass parts.')).toBeNull()
    await user.click(row)
    expect(row).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById(row.getAttribute('aria-controls')!)).toHaveTextContent(
      'The docs say to pass parts.',
    )
    expect(screen.queryByRole('button', { name: /Searched the web/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Looking it up/ })).toBeNull()
  })

  it('marks a running row busy and an error row not', () => {
    render(
      <ProcessTimeline
        status="running"
        durationSeconds={null}
        defaultOpen
        steps={[
          { id: 'r', kind: 'search', label: 'Searched the web: x', status: 'running' },
          { id: 'e', kind: 'tool', label: 'Ran lookup', status: 'error' },
        ]}
      />,
    )
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveAttribute('aria-busy', 'true')
    expect(items[1]).not.toHaveAttribute('aria-busy')
  })

  it('renders nothing without steps', () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders a step body through renderDetail', () => {
    render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={steps}
        defaultOpen
        renderDetail={(step) => <strong data-testid="custom-body">{step.detail}</strong>}
      />,
    )
    const row = screen.getByRole('button', { name: /Thought: check the docs/ })
    fireEvent.click(row)
    const region = document.getElementById(row.getAttribute('aria-controls')!)
    expect(within(region!).getByTestId('custom-body')).toHaveTextContent('The docs say to pass parts.')
    expect(region).not.toHaveClass('whitespace-pre-line')
    expect(row).toHaveAttribute('aria-expanded', 'true')
  })

  it('keeps the plain body when renderDetail returns null', () => {
    render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={steps}
        defaultOpen
        renderDetail={(step) => (step.kind === 'thinking' ? null : <span>custom</span>)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Thought: check the docs/ }))
    const region = screen.getByRole('region', { name: /Thought: check the docs/ })
    expect(region).toHaveClass('whitespace-pre-line')
    expect(region).toHaveClass('text-[var(--mt-text-tertiary)]')
    expect(region).toHaveTextContent('The docs say to pass parts.')
    expect(screen.queryByText('custom')).toBeNull()
  })

  it('caps the step body height and lets it scroll', () => {
    render(<ProcessTimeline status="done" durationSeconds={1} steps={steps} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /Thought: check the docs/ }))
    const region = screen.getByRole('region', { name: /Thought: check the docs/ })
    expect(region).toHaveClass('max-h-[min(50vh,320px)]')
    expect(region).toHaveClass('overflow-y-auto')
  })

  it('has no a11y violations', async () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={steps} defaultOpen />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
