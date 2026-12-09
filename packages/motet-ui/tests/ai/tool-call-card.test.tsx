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

  describe('labels', () => {
    const labels = {
      running: '运行中',
      done: '完成',
      error: '出错',
      output: '输出',
      input: '参数',
    }

    it('keeps the English defaults explicitly', () => {
      render(<ToolCallCard tool={{ ...tool, durationMs: undefined }} defaultOpen />)
      expect(screen.getByText('Done')).toBeInTheDocument()
      expect(screen.getByText('Arguments')).toBeInTheDocument()
      expect(screen.getByText('Output')).toBeInTheDocument()
    })

    it('overrides the running status and waiting state', () => {
      render(
        <ToolCallCard
          tool={{ ...tool, status: 'running', durationMs: undefined, output: undefined }}
          labels={labels}
          defaultOpen
        />,
      )
      expect(screen.getByText('运行中')).toBeInTheDocument()
      expect(screen.queryByText('Running')).toBeNull()
      expect(screen.getByText('参数')).toBeInTheDocument()
      expect(screen.getByText('输出')).toBeInTheDocument()
    })

    it('overrides done, with and without a duration', () => {
      const { rerender } = render(
        <ToolCallCard tool={{ ...tool, durationMs: undefined }} labels={labels} defaultOpen />,
      )
      expect(screen.getByText('完成')).toBeInTheDocument()
      expect(screen.queryByText('Done')).toBeNull()
      rerender(<ToolCallCard tool={tool} labels={labels} defaultOpen />)
      expect(screen.getByText('240ms')).toBeInTheDocument()
      expect(screen.queryByText('完成')).toBeNull()
    })

    it('overrides error in the status pill and the section heading', () => {
      const { rerender } = render(
        <ToolCallCard tool={{ ...tool, status: 'error', output: 'boom' }} labels={labels} defaultOpen />,
      )
      expect(screen.getByText('出错 · 240ms')).toBeInTheDocument()
      expect(screen.getByText('出错')).toBeInTheDocument()
      expect(screen.queryByText('Error')).toBeNull()
      rerender(
        <ToolCallCard
          tool={{ ...tool, status: 'error', durationMs: undefined, output: 'boom' }}
          labels={labels}
          defaultOpen
        />,
      )
      expect(screen.getAllByText('出错')).toHaveLength(2)
    })

    it('falls back per key when labels are partial', () => {
      render(<ToolCallCard tool={{ ...tool, durationMs: undefined }} labels={{ output: '输出', done: undefined }} defaultOpen />)
      expect(screen.getByText('输出')).toBeInTheDocument()
      expect(screen.getByText('Done')).toBeInTheDocument()
      expect(screen.getByText('Arguments')).toBeInTheDocument()
    })

    it('accepts React nodes and has no a11y violations', async () => {
      const { container } = render(
        <ToolCallCard
          tool={{ ...tool, status: 'error', output: 'boom' }}
          labels={{ error: <b data-testid="e">出错</b> }}
          defaultOpen
        />,
      )
      expect(screen.getAllByTestId('e')).toHaveLength(2)
      expect(await axe(container)).toHaveNoViolations()
    })
  })
})
