import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { ThinkingAccordion, type ThinkingStep } from '@/components/ai/thinking-accordion'

const steps: ThinkingStep[] = [
  { id: 'a', label: 'Parse the request', detail: 'Reading the prompt' },
  { id: 'b', label: 'Plan' },
]

describe('ThinkingAccordion', () => {
  it('formats integer durations without a decimal', () => {
    render(<ThinkingAccordion status="done" durationSeconds={12} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Thought for 12s')
  })

  it('formats fractional durations with one decimal', () => {
    render(<ThinkingAccordion status="done" durationSeconds={4.62} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Thought for 4.6s')
  })

  it('supports custom labels', () => {
    const { rerender } = render(
      <ThinkingAccordion
        status="done"
        durationSeconds={3}
        steps={steps}
        formatDoneLabel={(s) => `Pensé ${s}s`}
      />,
    )
    expect(screen.getByRole('button')).toHaveTextContent('Pensé 3s')
    rerender(
      <ThinkingAccordion status="thinking" durationSeconds={0} steps={steps} thinkingLabel="Working" />,
    )
    expect(screen.getByRole('button')).toHaveTextContent('Working')
  })

  it('shows the shimmering default label while thinking', () => {
    render(<ThinkingAccordion status="thinking" durationSeconds={0} steps={steps} />)
    expect(screen.getByText('Thinking and verifying steps…')).toHaveClass('motet-text-shimmer')
  })

  it('toggles with Enter and wires aria-expanded / aria-controls', async () => {
    const user = userEvent.setup()
    render(<ThinkingAccordion status="done" durationSeconds={1} steps={steps} />)
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Parse the request')).toBeNull()
    button.focus()
    await user.keyboard('{Enter}')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const region = document.getElementById(button.getAttribute('aria-controls')!)
    expect(region).toHaveTextContent('Parse the request')
    expect(region).toHaveTextContent('Reading the prompt')
    await user.keyboard('{Enter}')
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('works controlled', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <ThinkingAccordion
        status="done"
        durationSeconds={1}
        steps={steps}
        open={false}
        onOpenChange={onOpenChange}
      />,
    )
    await user.click(screen.getByRole('button'))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
  })

  it('respects defaultOpen and has no a11y violations', async () => {
    const { container } = render(
      <ThinkingAccordion status="done" durationSeconds={1} steps={steps} defaultOpen />,
    )
    expect(screen.getByText('Plan')).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders "Thought" with no digits when the duration is unknown', () => {
    render(<ThinkingAccordion status="done" durationSeconds={null} steps={steps} />)
    const text = screen.getByRole('button').textContent ?? ''
    expect(text).toContain('Thought')
    expect(text).not.toMatch(/Thought for/)
    expect(text.replace(/\d+ steps?/, '')).not.toMatch(/\d/)
  })

  it('keeps 0 as a real reading and formats 12 and 12.5 explicitly', () => {
    const { rerender } = render(<ThinkingAccordion status="done" durationSeconds={0} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Thought for 0s')
    rerender(<ThinkingAccordion status="done" durationSeconds={12} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Thought for 12s')
    rerender(<ThinkingAccordion status="done" durationSeconds={12.5} steps={steps} />)
    expect(screen.getByRole('button')).toHaveTextContent('Thought for 12.5s')
  })

  it('passes null to a custom formatDoneLabel and accepts a node', () => {
    const fn = vi.fn((s: number | null) => <em data-testid="n">{s === null ? '已思考' : `${s}秒`}</em>)
    render(<ThinkingAccordion status="done" durationSeconds={null} steps={steps} formatDoneLabel={fn} />)
    expect(fn).toHaveBeenCalledWith(null)
    expect(screen.getByTestId('n')).toHaveTextContent('已思考')
  })
})

