import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_STEP_DEPTH as EXPORTED_MAX_STEP_DEPTH, type ProcessDoneInfo } from '@/ai'
import { MAX_STEP_DEPTH, ProcessTimeline, type ProcessStep } from '@/components/ai/process-timeline'
import { MotetProvider } from '@/components/foundation/provider'
import type { MotetLabels } from '@/lib/motet-labels'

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
    expect(formatDoneLabel).toHaveBeenCalledWith(expect.objectContaining({ durationSeconds: 3, stepCount: 3 }))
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

const structured: ProcessStep = {
  id: 't',
  kind: 'tool',
  label: 'Ran sort',
  badge: 'sort',
  meta: 'quick · desc · 5 numbers',
  sections: [
    { label: 'Input', text: '{"id":7}' },
    { label: 'Result', text: '{"ok":true}' },
  ],
}

describe('structured process steps', () => {
  it('renders a badge and meta on a structured step', () => {
    render(<ProcessTimeline status="done" durationSeconds={1} steps={[structured]} defaultOpen />)
    expect(screen.getByText('sort')).toBeInTheDocument()
    expect(screen.getByText(/quick · desc/)).toBeInTheDocument()
    expect(screen.getByText('Ran sort')).toBeInTheDocument()
  })

  it('renders labelled sections instead of plain text', () => {
    render(<ProcessTimeline status="done" durationSeconds={1} steps={[structured]} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /Ran sort/ }))
    const region = screen.getByRole('region', { name: /Ran sort/ })
    expect(within(region).getByText('Input')).toBeInTheDocument()
    expect(within(region).getByText('Result')).toBeInTheDocument()
    expect(region).toHaveTextContent('{"id":7}')
    expect(region).toHaveTextContent('{"ok":true}')
    expect(region).not.toHaveClass('whitespace-pre-line')
  })

  it('marks an error section with the danger token', () => {
    const failed: ProcessStep = {
      id: 'e', kind: 'tool', label: 'Ran lookup', status: 'error',
      sections: [{ label: 'Error', text: 'boom', tone: 'error' }],
    }
    render(<ProcessTimeline status="done" durationSeconds={1} steps={[failed]} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /Ran lookup/ }))
    expect(screen.getByText('boom')).toHaveClass('text-[var(--mt-status-danger)]')
  })

  it('keeps plain-text bodies for steps without sections', () => {
    render(<ProcessTimeline status="done" durationSeconds={1} steps={steps} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /Thought: check the docs/ }))
    const region = screen.getByRole('region', { name: /Thought: check the docs/ })
    expect(region).toHaveClass('whitespace-pre-line')
    expect(region).toHaveTextContent('The docs say to pass parts.')
  })

  it('calls renderDetail for a section-only step', () => {
    const renderDetail = vi.fn(() => <strong>custom body</strong>)
    render(
      <ProcessTimeline status="done" durationSeconds={1} steps={[structured]} defaultOpen renderDetail={renderDetail} />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Ran sort/ }))
    expect(renderDetail).toHaveBeenCalledWith(structured)
    const region = screen.getByRole('region', { name: /Ran sort/ })
    expect(within(region).getByText('custom body')).toBeInTheDocument()
    expect(region).not.toHaveClass('whitespace-pre-line')
  })

  it('prefers sections over detail when renderDetail returns null', () => {
    const both: ProcessStep = { ...structured, detail: 'OLD PLAIN' }
    render(
      <ProcessTimeline status="done" durationSeconds={1} steps={[both]} defaultOpen renderDetail={() => null} />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Ran sort/ }))
    const region = screen.getByRole('region', { name: /Ran sort/ })
    expect(within(region).getByText('Input')).toBeInTheDocument()
    expect(region).not.toHaveTextContent('OLD PLAIN')
    expect(region).not.toHaveClass('whitespace-pre-line')
  })

  it('truncates long badge, meta and section text', () => {
    const long: ProcessStep = {
      id: 'l', kind: 'tool', label: 'Ran tool',
      badge: 'x'.repeat(50), meta: 'm'.repeat(200),
      sections: [{ label: 'Input', text: 'z'.repeat(5000) }],
    }
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[long]} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /Ran tool/ }))
    expect(container.textContent).toContain(`${'x'.repeat(32)}…`)
    expect(container.textContent).toContain(`${'m'.repeat(120)}…`)
    expect(container.textContent).toContain(`${'z'.repeat(4000)}…`)
    expect(container.textContent).not.toContain('z'.repeat(4001))
  })

  it('has no a11y violations', async () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[structured]} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /Ran sort/ }))
    expect(await axe(container)).toHaveNoViolations()
  })
})

const toolCall: ProcessStep = {
  id: 'c',
  kind: 'toolCall',
  badge: 'sort',
  meta: 'quick · desc · 5 numbers',
  sections: [{ label: 'Input', text: '{}' }],
}

describe('skill steps', () => {
  const skill: ProcessStep = {
    id: 'sk',
    kind: 'skill',
    badge: 'workspace-summary',
    sections: [{ label: 'Instructions', text: '1. Call listFiles().' }],
  }

  it('renders a dedicated icon and status dot with the shared badge', () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[skill]} defaultOpen />)

    const icon = container.querySelector('[data-mt-tool-icon="skill"]')
    expect(icon).toHaveClass('text-[var(--mt-text-tertiary)]')
    expect(icon).not.toHaveClass('text-[var(--mt-status-skill)]')
    expect(container.querySelector('[data-mt-step-kind="skill"]')).not.toBeNull()
    expect(container.querySelector('[data-mt-tool-call]')).not.toBeNull()
    expect(container.querySelector('[data-mt-tool-status="done"]')).toHaveClass('bg-[var(--mt-status-success)]')
    expect(screen.getByText('workspace-summary')).toHaveClass('bg-[var(--mt-bg-subtle)]')
    expect(screen.getByText('workspace-summary')).toHaveClass('text-[var(--mt-text-secondary)]')
    expect(screen.getByText('workspace-summary')).not.toHaveClass('bg-[var(--mt-status-skill-bg)]')
    expect(screen.queryByText(/Ran /)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /workspace-summary/ }))
    expect(screen.getByRole('region', { name: /workspace-summary/ })).toHaveTextContent('1. Call listFiles().')
  })

  it('uses the danger colour for an error and keeps generic rows neutral', () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={[skill, { ...skill, id: 'bad', status: 'error' }, toolCall]}
        defaultOpen
      />,
    )

    const icons = container.querySelectorAll('[data-mt-tool-icon="skill"]')
    expect(icons[1]).toHaveClass('text-[var(--mt-status-danger)]')
    expect(icons[1]).not.toHaveClass('text-[var(--mt-status-skill)]')
    expect(screen.getByText('sort')).toHaveClass('bg-[var(--mt-bg-subtle)]')
    expect(screen.getByText('sort')).not.toHaveClass('bg-[var(--mt-status-skill-bg)]')
  })

  it('has no a11y violations', async () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[skill]} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /workspace-summary/ }))
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('tool-call steps', () => {
  it('renders a dedicated icon and row marker without a redundant label', () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[toolCall]} defaultOpen />)
    expect(container.querySelector('[data-mt-tool-call]')).not.toBeNull()
    expect(container.querySelector('[data-mt-tool-icon="wrench"]')).not.toBeNull()
    expect(screen.getByText('sort')).toBeInTheDocument()
    expect(screen.getByText(/quick · desc/)).toBeInTheDocument()
    expect(screen.queryByText(/Ran /)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /sort/ }))
    expect(screen.getByRole('region', { name: /sort/ })).toHaveTextContent('Input')
  })

  it('uses the shared bare icon without a background square', () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[toolCall]} defaultOpen />)
    const icon = container.querySelector('[data-mt-tool-icon="wrench"]')
    expect(icon).toHaveClass('text-[var(--mt-text-tertiary)]')
    expect(icon?.parentElement).not.toHaveClass('bg-[var(--mt-bg-subtle)]')
  })

  it('shows a status dot that follows the step status', () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={[toolCall, { ...toolCall, id: 'e', status: 'error' }]}
        defaultOpen
      />,
    )
    expect(container.querySelector('[data-mt-tool-status="done"]')).toHaveClass('bg-[var(--mt-status-success)]')
    expect(container.querySelector('[data-mt-tool-status="error"]')).toHaveClass('bg-[var(--mt-status-danger)]')
  })

  it('keeps a labelled plain row when a label is present', () => {
    render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={[{ ...toolCall, label: 'Sorted 5 numbers' }]}
        defaultOpen
      />,
    )
    expect(screen.getByText('Sorted 5 numbers')).toBeInTheDocument()
  })

  it('has no a11y violations', async () => {
    const { container } = render(<ProcessTimeline status="done" durationSeconds={1} steps={[toolCall]} defaultOpen />)
    fireEvent.click(screen.getByRole('button', { name: /sort/ }))
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('nested agent steps', () => {
  const nested: ProcessStep[] = [
    {
      id: 'agent-1',
      kind: 'agent',
      label: 'Researcher',
      badge: 'subagent',
      meta: '2 steps',
      children: [
        { id: 'child-1', kind: 'search', label: 'Searched the web: motet-ui nested' },
        {
          id: 'child-2',
          kind: 'toolCall',
          badge: 'readFile',
          meta: 'package.json',
          children: [{ id: 'grandchild-1', kind: 'open', label: 'Opened a page: nested' }],
        },
      ],
    },
    { id: 'agent-2', kind: 'agent', label: 'Writer' },
  ]

  it('exports MAX_STEP_DEPTH from the ai entry', () => {
    expect(MAX_STEP_DEPTH).toBe(4)
    expect(EXPORTED_MAX_STEP_DEPTH).toBe(MAX_STEP_DEPTH)
  })

  it('renders nested steps of an agent row in order with their kinds', () => {
    const { container } = render(
      <ProcessTimeline status="done" durationSeconds={3} steps={nested} defaultOpen />,
    )
    const agentRows = container.querySelectorAll('[data-mt-step-kind="agent"]')
    expect(agentRows).toHaveLength(2)
    const nestedList = agentRows[0]!.querySelector('ol')
    expect(nestedList).not.toBeNull()
    const items = Array.from(nestedList!.children)
    expect(items.map((item) => item.getAttribute('data-mt-step-kind'))).toEqual(['search', 'toolCall'])
    expect(items[0]).toHaveTextContent('Searched the web: motet-ui nested')
    expect(items[1]).toHaveTextContent('readFile')
    const grandchild = items[1]!.querySelector('[data-mt-step-kind="open"]')
    expect(grandchild).not.toBeNull()
    expect(grandchild).toHaveTextContent('Opened a page: nested')
  })

  it('renders nested agent children without opening the parent row', () => {
    render(<ProcessTimeline status="done" durationSeconds={3} steps={nested} defaultOpen />)
    expect(screen.queryByRole('button', { name: /Researcher/ })).toBeNull()
    expect(screen.getByText('Searched the web: motet-ui nested')).toBeInTheDocument()
  })

  it('stops recursing past MAX_STEP_DEPTH', () => {
    const chain = (depth: number): ProcessStep => ({
      id: `depth-${depth}`,
      kind: 'agent',
      label: `Level ${depth}`,
      children: depth < MAX_STEP_DEPTH + 2 ? [chain(depth + 1)] : undefined,
    })
    const { container } = render(
      <ProcessTimeline status="done" durationSeconds={1} steps={[chain(0)]} defaultOpen />,
    )
    for (let depth = 0; depth <= MAX_STEP_DEPTH; depth += 1) {
      expect(screen.getByText(`Level ${depth}`)).toBeInTheDocument()
    }
    expect(screen.queryByText(`Level ${MAX_STEP_DEPTH + 1}`)).toBeNull()
    expect(container.querySelectorAll('[data-mt-step-kind="agent"]')).toHaveLength(MAX_STEP_DEPTH + 1)
  })

  it('does not overflow on self-referencing children', () => {
    const cyclic: ProcessStep = { id: 'loop', kind: 'agent', label: 'Loop' }
    cyclic.children = [cyclic]
    const { container } = render(
      <ProcessTimeline status="done" durationSeconds={1} steps={[cyclic]} defaultOpen />,
    )
    expect(container.querySelectorAll('[data-mt-step-kind="agent"]')).toHaveLength(MAX_STEP_DEPTH + 1)
    expect(screen.getAllByText('Loop')).toHaveLength(MAX_STEP_DEPTH + 1)
  })

  it('reuses the tool-call bare icon, badge and status dot for agent rows', () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={[
          { id: 'a1', kind: 'agent', badge: 'researcher', meta: 'looked it up' },
          { id: 'a2', kind: 'agent', badge: 'writer', status: 'error' },
        ]}
        defaultOpen
      />,
    )
    const icons = container.querySelectorAll('[data-mt-tool-icon="agent"]')
    expect(icons).toHaveLength(2)
    expect(icons[0]).toHaveClass('text-[var(--mt-text-tertiary)]')
    expect(icons[0]!.parentElement).not.toHaveClass('bg-[var(--mt-bg-subtle)]')
    expect(icons[1]).toHaveClass('text-[var(--mt-status-danger)]')
    expect(container.querySelectorAll('[data-mt-tool-call]')).toHaveLength(2)
    expect(container.querySelector('[data-mt-tool-status="done"]')).toHaveClass('bg-[var(--mt-status-success)]')
    expect(container.querySelector('[data-mt-tool-status="error"]')).toHaveClass('bg-[var(--mt-status-danger)]')
    expect(screen.getByText('researcher')).toHaveClass('bg-[var(--mt-bg-subtle)]')
    expect(screen.getByText('looked it up')).toBeInTheDocument()
  })

  it('prefers renderDetail over sections and detail on an agent step while keeping its children', () => {
    const withBody: ProcessStep = {
      id: 'agent-body',
      kind: 'agent',
      label: 'Researcher',
      detail: 'PLAIN DETAIL',
      sections: [{ label: 'Summary', text: 'SECTION BODY' }],
      children: [{ id: 'kid', kind: 'thinking', label: 'Thought: child' }],
    }
    const { rerender } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={[withBody]}
        defaultOpen
        renderDetail={() => <strong>custom body</strong>}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Researcher/ }))
    const region = screen.getByRole('region', { name: /Researcher/ })
    expect(within(region).getByText('custom body')).toBeInTheDocument()
    expect(region).not.toHaveTextContent('SECTION BODY')
    expect(region).not.toHaveTextContent('PLAIN DETAIL')
    expect(screen.getByText('Thought: child')).toBeInTheDocument()

    rerender(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        steps={[withBody]}
        defaultOpen
        renderDetail={() => null}
      />,
    )
    const fallback = screen.getByRole('region', { name: /Researcher/ })
    expect(fallback).toHaveTextContent('SECTION BODY')
    expect(fallback).not.toHaveTextContent('PLAIN DETAIL')
  })

  it('has no a11y violations with nested steps', async () => {
    const { container } = render(
      <ProcessTimeline status="done" durationSeconds={3} steps={nested} defaultOpen />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('semantic file icons', () => {
  it('renders Eye, FilePen and SquareTerminal for read, edit and command', () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[
          { id: 'r', kind: 'read', label: 'Read a.md' },
          { id: 'e', kind: 'edit', label: 'Edited a.md' },
          { id: 'c', kind: 'command', label: 'psql -c "x"' },
        ]}
      />,
    )

    const read = container.querySelector('[data-mt-step-icon="read"]')
    const edit = container.querySelector('[data-mt-step-icon="edit"]')
    const command = container.querySelector('[data-mt-step-icon="command"]')
    expect(read).not.toBeNull()
    expect(edit).not.toBeNull()
    expect(command).not.toBeNull()
    for (const icon of [read, edit, command]) {
      expect(icon).toHaveClass('text-[var(--mt-text-tertiary)]')
    }
    expect(container.querySelector('svg.lucide-eye')).toBe(read)
    expect(container.querySelector('svg.lucide-file-pen')).toBe(edit)
    expect(container.querySelector('svg.lucide-square-terminal')).toBe(command)
  })

  it('keeps the shared bare icon style on error', () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[{ id: 'e2', kind: 'edit', status: 'error' }]}
      />,
    )
    const icon = container.querySelector('[data-mt-step-icon="edit"]')
    expect(icon).not.toBeNull()
    expect(icon).toHaveClass('text-[var(--mt-status-danger)]')
    expect(icon).toHaveClass('h-3.5', 'w-3.5', 'shrink-0')
    expect(icon!.parentElement).not.toHaveClass('bg-[var(--mt-bg-subtle)]')
  })
})

describe('waiting steps', () => {
  const waiting: ProcessStep = { id: 'w', kind: 'toolCall', badge: 'deleteFile', status: 'waiting' }
  const done: ProcessStep = { id: 'd', kind: 'toolCall', badge: 'readFile', status: 'done' }

  it('uses a neutral status dot and readable Waiting text instead of success or danger', () => {
    const { container } = render(
      <ProcessTimeline status="running" durationSeconds={null} steps={[waiting]} defaultOpen />,
    )
    const dot = container.querySelector('[data-mt-tool-status="waiting"]')
    expect(dot).not.toBeNull()
    expect(dot).toHaveClass('bg-[var(--mt-text-tertiary)]')
    expect(dot).not.toHaveClass('bg-[var(--mt-status-success)]')
    expect(dot).not.toHaveClass('bg-[var(--mt-status-danger)]')
    expect(screen.getByText('Waiting')).toBeInTheDocument()
    const row = container.querySelector('[data-mt-step-kind="toolCall"]')!
    expect(row).not.toHaveAttribute('aria-busy')
    expect(row.querySelector('svg.animate-spin')).toBeNull()
  })

  it('keeps waiting and done rows distinct when they coexist', () => {
    const { container } = render(
      <ProcessTimeline status="done" durationSeconds={1} steps={[done, waiting]} defaultOpen />,
    )
    const rows = Array.from(container.querySelectorAll('[data-mt-step-kind="toolCall"]'))
    expect(rows).toHaveLength(2)

    const doneRow = rows[0]!
    expect(doneRow.querySelector('[data-mt-tool-status="done"]')).toHaveClass(
      'bg-[var(--mt-status-success)]',
    )
    expect(doneRow.querySelector('[data-mt-tool-status="waiting"]')).toBeNull()
    expect(doneRow.textContent).not.toContain('Waiting')

    const waitingRow = rows[1]!
    const waitingDot = waitingRow.querySelector('[data-mt-tool-status="waiting"]')
    expect(waitingDot).not.toBeNull()
    expect(waitingDot).toHaveClass('bg-[var(--mt-text-tertiary)]')
    expect(waitingDot).not.toHaveClass('bg-[var(--mt-status-success)]')
    expect(waitingDot).not.toHaveClass('bg-[var(--mt-status-danger)]')
    expect(waitingRow).toHaveTextContent('Waiting')
    expect(waitingRow.querySelector('[data-mt-tool-status="done"]')).toBeNull()

    expect(container.querySelectorAll('[data-mt-tool-status="done"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-mt-tool-status="waiting"]')).toHaveLength(1)
  })

  it('shows Waiting on an expandable row and keeps its body working', () => {
    const withBody: ProcessStep = {
      ...waiting,
      sections: [{ label: 'Input', text: '{"path":"notes.md"}' }],
    }
    render(<ProcessTimeline status="running" durationSeconds={null} steps={[withBody]} defaultOpen />)
    const row = screen.getByRole('button', { name: /deleteFile/ })
    expect(within(row).getByText('Waiting')).toBeInTheDocument()
    fireEvent.click(row)
    expect(screen.getByRole('region', { name: /deleteFile/ })).toHaveTextContent('notes.md')
  })

  it('shows readable Waiting text on non-tool steps without adding a status dot', () => {
    const plain: ProcessStep = { id: 'p', kind: 'tool', label: 'Needs approval', status: 'waiting' }
    const { container } = render(
      <ProcessTimeline status="running" durationSeconds={null} steps={[plain]} defaultOpen />,
    )
    const row = container.querySelector('[data-mt-step-kind="tool"]')!
    expect(row).toHaveTextContent('Waiting')
    expect(row.querySelector('[data-mt-tool-status]')).toBeNull()
  })

  it('shows a host-owned decision card on a waiting step with no body', () => {
    render(
      <ProcessTimeline
        status="running"
        durationSeconds={null}
        steps={[waiting]}
        defaultOpen
        renderDetail={(step) =>
          step.status === 'waiting' ? <strong data-testid="approval-card">Needs approval</strong> : undefined
        }
      />,
    )
    const row = screen.getByRole('button', { name: /deleteFile/ })
    expect(row).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(row)
    expect(screen.getByTestId('approval-card')).toHaveTextContent('Needs approval')
    expect(screen.getByRole('region', { name: /deleteFile/ })).toHaveTextContent('Needs approval')
  })

  it('renders no approve or deny controls', () => {
    render(<ProcessTimeline status="running" durationSeconds={null} steps={[waiting]} defaultOpen />)
    expect(screen.queryByRole('button', { name: /approve|deny/i })).toBeNull()
    expect(screen.queryByText(/approve|deny/i)).toBeNull()
  })

  it('has no a11y violations', async () => {
    const { container } = render(
      <ProcessTimeline status="done" durationSeconds={1} steps={[done, waiting]} defaultOpen />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('semantic step labels', () => {
  it('renders toned segments instead of a plain label', () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[
          {
            id: 's',
            kind: 'edit',
            label: 'IGNORED',
            segments: [
              { text: 'Edited', tone: 'muted' },
              { text: 'a.md', tone: 'strong' },
              { text: '+9', tone: 'success' },
              { text: '-1', tone: 'danger' },
            ],
          },
        ]}
      />,
    )

    expect(screen.queryByText('IGNORED')).toBeNull()
    const row = container.querySelector<HTMLElement>('[data-mt-step-kind="edit"]')!
    expect(within(row).getByText('Edited')).toHaveClass('text-[var(--mt-text-tertiary)]')
    expect(within(row).getByText('a.md')).toHaveClass('text-[var(--mt-text-primary)]', 'font-medium')
    expect(within(row).getByText('+9')).toHaveClass('text-[var(--mt-status-success)]')
    expect(within(row).getByText('-1')).toHaveClass('text-[var(--mt-status-danger)]')
  })

  it('clips segment count and text without hard-coded colours', () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[
          {
            id: 'c',
            kind: 'edit',
            segments: [
              { text: 'one' },
              { text: 'two' },
              { text: 'three' },
              { text: 'z'.repeat(200), tone: 'strong' },
              { text: 'five' },
              { text: 'six' },
              { text: 'seven' },
              { text: 'eight' },
              { text: 'NINTH SEGMENT' },
            ],
          },
        ]}
      />,
    )

    const row = container.querySelector<HTMLElement>('[data-mt-step-kind="edit"]')!
    const clipped = within(row).getByText(`${'z'.repeat(119)}…`)
    expect(clipped.textContent).toBe(`${'z'.repeat(119)}…`)
    expect(clipped.textContent).toHaveLength(120)
    expect(container.textContent).not.toContain('z'.repeat(120))
    expect(container.textContent).not.toContain('NINTH SEGMENT')
    for (const span of container.querySelectorAll('span')) {
      expect(span.className).not.toMatch(/#|rgb\(/)
    }
  })

  it('keeps segments on an expandable row and passes axe', async () => {
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[
          {
            id: 'e',
            kind: 'edit',
            detail: 'body',
            segments: [
              { text: 'Edited', tone: 'muted' },
              { text: 'b.md', tone: 'strong' },
            ],
          },
        ]}
      />,
    )

    const row = screen.getByRole('button', { name: /Edited/ })
    expect(row).toHaveAttribute('aria-expanded', 'false')
    expect(within(row).getByText('b.md')).toHaveClass('text-[var(--mt-text-primary)]')
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('step copy actions', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('copies bounded text and reports success', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const onCopyStep = vi.fn()
    const onCopyStepError = vi.fn()
    const copyStep: ProcessStep = {
      id: 'c',
      kind: 'edit',
      copy: { text: '+a\n-b', label: 'Copy change' },
      segments: [
        { text: 'Edited', tone: 'muted' },
        { text: 'a.md', tone: 'strong' },
      ],
    }
    render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[copyStep]}
        onCopyStep={onCopyStep}
        onCopyStepError={onCopyStepError}
      />,
    )

    const button = screen.getByRole('button', { name: 'Copy change' })
    await user.click(button)
    expect(writeText).toHaveBeenCalledWith('+a\n-b')
    await waitFor(() => expect(onCopyStep).toHaveBeenCalledWith(copyStep))
    expect(button).toHaveAttribute('aria-label', 'Copied')
    expect(button.querySelector('svg.lucide-check')).not.toBeNull()
    expect(onCopyStepError).not.toHaveBeenCalled()
  })

  it('reports a missing or rejecting clipboard', async () => {
    const user = userEvent.setup()
    const onCopyStep = vi.fn()
    const onCopyStepError = vi.fn()
    const copyStep: ProcessStep = {
      id: 'c', kind: 'edit', copy: { text: '+a', label: 'Copy change' },
    }
    const renderTimeline = () =>
      render(
        <ProcessTimeline
          status="done"
          durationSeconds={1}
          defaultOpen
          steps={[copyStep]}
          onCopyStep={onCopyStep}
          onCopyStepError={onCopyStepError}
        />,
      )

    vi.stubGlobal('navigator', { clipboard: undefined })
    const { unmount } = renderTimeline()
    await user.click(screen.getByRole('button', { name: 'Copy change' }))
    expect(onCopyStepError).toHaveBeenCalledTimes(1)
    expect(onCopyStep).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Copy change' })).toBeInTheDocument()
    unmount()

    const error = new Error('denied')
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(error) } })
    renderTimeline()
    await user.click(screen.getByRole('button', { name: 'Copy change' }))
    await waitFor(() => expect(onCopyStepError).toHaveBeenCalledWith(error))
    expect(onCopyStep).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Copy change' })).toBeInTheDocument()
  })

  it('keeps copy outside the disclosure button with axe clean', async () => {
    const user = userEvent.setup()
    const onCopyStep = vi.fn()
    const onCopyStepError = vi.fn()
    const step: ProcessStep = {
      id: 'c',
      kind: 'edit',
      copy: { text: '+a\n-b', label: 'Copy change' },
      segments: [
        { text: 'Edited', tone: 'muted' },
        { text: 'a.md', tone: 'strong' },
      ],
      sections: [{ label: 'Diff', text: '+a\n-b' }],
    }
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[step]}
        onCopyStep={onCopyStep}
        onCopyStepError={onCopyStepError}
      />,
    )

    const copy = screen.getByRole('button', { name: /Copy change/ })
    const disclosure = screen.getByRole('button', { name: /Edited/ })
    expect(copy.parentElement?.closest('button')).toBeNull()
    expect(within(disclosure).queryByRole('button', { name: /Copy/ })).toBeNull()
    expect(await axe(container)).toHaveNoViolations()

    await user.click(disclosure)
    const region = document.getElementById(disclosure.getAttribute('aria-controls')!)
    expect(region).toHaveAttribute('role', 'region')
    expect(within(region!).getByText('Diff')).toBeInTheDocument()
    expect(region).toHaveTextContent('+a')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('suppresses the status dot when asked', () => {
    const onCopyStep = vi.fn()
    const onCopyStepError = vi.fn()
    const { container } = render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[
          { id: 'a', kind: 'agent', statusDot: false },
          { id: 'b', kind: 'agent' },
        ]}
        onCopyStep={onCopyStep}
        onCopyStepError={onCopyStepError}
      />,
    )

    const rows = container.querySelectorAll('[data-mt-step-kind="agent"]')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.querySelector('[data-mt-tool-status]')).toBeNull()
    expect(rows[1]!.querySelector('[data-mt-tool-status="done"]')).toHaveClass('bg-[var(--mt-status-success)]')
    expect(container.querySelectorAll('[data-mt-tool-status="done"]')).toHaveLength(1)
  })

  it('clips a 5000-character copy text', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const onCopyStep = vi.fn()
    const onCopyStepError = vi.fn()
    render(
      <ProcessTimeline
        status="done"
        durationSeconds={1}
        defaultOpen
        steps={[{ id: 'c', kind: 'edit', copy: { text: 'x'.repeat(5000), label: 'Copy long' } }]}
        onCopyStep={onCopyStep}
        onCopyStepError={onCopyStepError}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Copy long' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1))
    const written = writeText.mock.calls[0]![0] as string
    expect(written.length).toBeLessThanOrEqual(4000)
    expect(written.endsWith('…')).toBe(true)
  })
})

describe('done summary info', () => {
  it('reports top-level kind counts, step count and error count', () => {
    const formatDoneLabel = vi.fn((info: ProcessDoneInfo) => `Summary ${info.stepCount}`)
    render(
      <ProcessTimeline
        status="done"
        durationSeconds={3}
        formatDoneLabel={formatDoneLabel}
        steps={[
          { id: 'r', kind: 'read' },
          { id: 'e', kind: 'edit' },
          { id: 'c', kind: 'toolCall' },
          { id: 't', kind: 'thinking' },
          { id: 'x', kind: 'edit', status: 'error' },
        ]}
      />,
    )

    expect(formatDoneLabel).toHaveBeenCalledWith({
      durationSeconds: 3,
      stepCount: 5,
      kindCounts: { read: 1, edit: 2, toolCall: 1, thinking: 1 },
      errorCount: 1,
    })
    expect(screen.getByText('Summary 5')).toBeInTheDocument()
  })
})

describe('header icon', () => {
  const headerIcon = <svg data-testid="hdr" className="text-[var(--mt-text-tertiary)]" />

  it('renders headerIcon when done and a spinner while running', () => {
    const { rerender } = render(
      <div className="motet">
        <ProcessTimeline status="done" durationSeconds={3} steps={steps} headerIcon={headerIcon} />
      </div>,
    )
    const header = screen.getByRole('button', { name: /Worked for 3s/ })
    expect(within(header).getByTestId('hdr')).toBeInTheDocument()
    expect(header.querySelector('svg.animate-spin')).toBeNull()
    for (const element of [header, ...header.querySelectorAll('*')]) {
      expect(element.getAttribute('class') ?? '').not.toMatch(/#|rgb\(/)
    }

    rerender(
      <div className="motet">
        <ProcessTimeline status="running" durationSeconds={null} steps={steps} headerIcon={headerIcon} />
      </div>,
    )
    const runningHeader = screen.getByRole('button', { name: /Working…/ })
    expect(screen.queryByTestId('hdr')).toBeNull()
    expect(runningHeader.querySelector('svg.animate-spin')).not.toBeNull()
  })
})

describe('provider labels', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const copyStep: ProcessStep = { id: 'c', kind: 'edit', copy: { text: '+a' } }
  const renderCopyStep = (labels: MotetLabels, copy: ProcessStep['copy'] = copyStep.copy) =>
    render(
      <MotetProvider labels={labels}>
        <ProcessTimeline
          status="done"
          durationSeconds={1}
          defaultOpen
          steps={[{ ...copyStep, copy }]}
        />
      </MotetProvider>,
    )

  it('uses provider labels for step copy and approval buttons', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({
      writeText: vi.fn().mockResolvedValue(undefined),
    } as unknown as Clipboard)

    const first = renderCopyStep({ copyStep: '复制步骤', copiedStep: '已复制' })
    await user.click(screen.getByRole('button', { name: '复制步骤' }))
    expect(await screen.findByRole('button', { name: '已复制' })).toBeInTheDocument()
    first.unmount()

    // `step.copy.label` still wins over the provider labels.
    const withLabel = renderCopyStep(
      { copyStep: '复制步骤', copiedStep: '已复制' },
      { text: '+a', label: 'Copy change' },
    )
    expect(screen.getByRole('button', { name: 'Copy change' })).toBeInTheDocument()
    withLabel.unmount()

    // Non-string context labels stay visible only as an English aria-label.
    const nonString = renderCopyStep({
      copyStep: <strong>复制步骤</strong>,
      copiedStep: <strong>已复制</strong>,
    })
    await user.click(screen.getByRole('button', { name: 'Copy step' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
    nonString.unmount()

    // A partial labels object leaves the omitted key at its English default.
    const partial = renderCopyStep({ copyStep: '复制步骤' })
    await user.click(screen.getByRole('button', { name: '复制步骤' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
    partial.unmount()
  })
})
