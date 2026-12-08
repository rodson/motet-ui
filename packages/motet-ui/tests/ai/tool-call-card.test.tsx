import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { ToolCallCard, type ToolCallData } from '@/components/ai/tool-call-card'

const tool: ToolCallData = {
  id: 't1',
  name: 'web_search',
  description: 'Searching the web',
  status: 'success',
  kind: 'search',
  durationMs: 240,
  input: '{"q":"motet"}',
  output: '{"hits":3}',
}

describe('ToolCallCard', () => {
  it('exposes output by keyboard', async () => {
    const user = userEvent.setup()
    render(<ToolCallCard tool={tool} />)
    const button = screen.getByRole('button')
    expect(screen.queryByText('{"hits":3}')).toBeNull()
    await user.tab()
    expect(button).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const region = document.getElementById(button.getAttribute('aria-controls')!)
    expect(region).toHaveTextContent('{"hits":3}')
    expect(region).toHaveTextContent('{"q":"motet"}')
    await user.keyboard(' ')
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows duration only when provided', () => {
    const { rerender } = render(<ToolCallCard tool={tool} />)
    expect(screen.getByText('240ms')).toBeInTheDocument()
    rerender(<ToolCallCard tool={{ ...tool, durationMs: undefined }} />)
    expect(screen.queryByText(/ms$/)).toBeNull()
  })

  it('shows a running state', () => {
    render(<ToolCallCard tool={{ ...tool, status: 'running', durationMs: undefined, output: undefined }} defaultOpen />)
    expect(screen.getByText('Running')).toBeInTheDocument()
    expect(screen.getByText('Waiting for result…')).toBeInTheDocument()
  })

  it('uses danger styling and an error label for failures', () => {
    render(<ToolCallCard tool={{ ...tool, status: 'error', output: 'boom' }} defaultOpen />)
    // Status pill (with duration) plus the output section label.
    expect(screen.getByText('Error · 240ms')).toBeInTheDocument()
    expect(screen.getByText('Error')).toBeInTheDocument()
    expect(screen.getByText('boom').className).toContain('--mt-status-danger')
  })

  it('lets a custom icon override the kind icon', () => {
    render(<ToolCallCard tool={{ ...tool, icon: <i data-testid="custom" /> }} />)
    expect(screen.getByTestId('custom')).toBeInTheDocument()
  })

  it('supports controlled open state', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(<ToolCallCard tool={tool} open={false} onOpenChange={onOpenChange} />)
    await user.click(screen.getByRole('button'))
    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it('has no a11y violations', async () => {
    const { container } = render(<ToolCallCard tool={tool} defaultOpen />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
