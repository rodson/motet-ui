import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Playground, type PlaygroundStatus } from '../../src/components/console/playground'

const statuses: PlaygroundStatus[] = ['idle', 'running', 'done', 'error']
const words: Record<PlaygroundStatus, string> = {
  idle: 'Idle',
  running: 'Running',
  done: 'Done',
  error: 'Error',
}

describe('Playground', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps the region role, title labelling and output busy state ahead of host div attributes', () => {
    const { rerender } = render(<Playground title="Prompt lab" role="group" aria-busy={false} />)

    const panel = screen.getByRole('region', { name: 'Prompt lab' })
    expect(panel).toHaveAttribute('role', 'region')
    expect(panel).toHaveAttribute('aria-labelledby')
    expect(within(panel).getByText('Prompt lab')).toHaveAttribute(
      'id',
      panel.getAttribute('aria-labelledby'),
    )
    expect(screen.getByRole('region', { name: 'Output' })).not.toHaveAttribute('aria-busy')

    rerender(<Playground title="Prompt lab" role="group" aria-busy={false} status="running" />)
    const running = screen.getByRole('region', { name: 'Prompt lab' })
    expect(running).toHaveAttribute('role', 'region')
    expect(running).toHaveAttribute('aria-labelledby')
    // The conflicting host attribute stays on the shell; the component-owned busy state lives on the output region.
    expect(running).toHaveAttribute('aria-busy', 'false')
    expect(screen.getByRole('region', { name: 'Output' })).toHaveAttribute('aria-busy', 'true')
  })

  it('names the panel with the title and announces an icon plus visible status text', () => {
    render(<Playground title="Prompt lab" description="Try a request" status="running" />)

    const panel = screen.getByRole('region', { name: 'Prompt lab' })
    expect(within(panel).getByText('Prompt lab')).toBeInTheDocument()
    expect(within(panel).getByText('Try a request')).toBeInTheDocument()
    const chip = within(panel).getByLabelText('Status: Running')
    expect(chip).toHaveAttribute('role', 'status')
    expect(chip).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('status', { name: 'Status: Running' })).toBe(chip)
    expect(chip).toHaveAttribute('aria-label', 'Status: Running')
    expect(within(chip).getByText('Running')).toBeInTheDocument()
    expect(within(chip).getByText('Running').className).toContain('--mt-text-')
    expect(chip.querySelector('[aria-hidden="true"]')).not.toBeNull()
    expect(chip.className).toContain('--mt-status-')
  })

  it('sets aria-busy on the output region only while running', () => {
    const { rerender } = render(<Playground title="Prompt lab" status="running" />)
    const panel = screen.getByRole('region', { name: 'Prompt lab' })
    expect(panel).not.toHaveAttribute('aria-busy')
    expect(screen.getByRole('region', { name: 'Output' })).toHaveAttribute('aria-busy', 'true')

    for (const status of ['idle', 'done', 'error'] as const) {
      rerender(<Playground title="Prompt lab" status={status} />)
      expect(panel).not.toHaveAttribute('aria-busy')
      expect(screen.getByRole('region', { name: 'Output' })).not.toHaveAttribute('aria-busy')
    }
  })

  it('renders host controls and output slots as given, in the named output region', () => {
    render(
      <Playground
        title="Prompt lab"
        controls={
          <label data-testid="host-controls">
            Model
            <select defaultValue="a">
              <option value="a">A</option>
            </select>
          </label>
        }
        output={<pre data-testid="host-output">host result</pre>}
      />,
    )

    const outputRegion = screen.getByRole('region', { name: 'Output' })
    expect(within(outputRegion).getByTestId('host-output').textContent).toBe('host result')
    expect(screen.getByTestId('host-controls')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveValue('a')
  })

  it('only reports Run and Reset clicks without fetching or changing slots or status', async () => {
    const user = userEvent.setup()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(''))
    const onRun = vi.fn()
    const onReset = vi.fn()
    const { container } = render(
      <Playground
        title="Prompt lab"
        status="done"
        controls={<span data-testid="host-controls">temperature 0</span>}
        output={<span data-testid="host-output">done result</span>}
        onRun={onRun}
        onReset={onReset}
      />,
    )
    const controls = container.querySelector('[data-testid="host-controls"]')
    const output = container.querySelector('[data-testid="host-output"]')

    await user.click(screen.getByRole('button', { name: 'Run' }))
    await user.click(screen.getByRole('button', { name: 'Reset' }))

    expect(onRun).toHaveBeenCalledTimes(1)
    expect(onRun).toHaveBeenCalledWith()
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(onReset).toHaveBeenCalledWith()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Status: Done')).toBeInTheDocument()
    expect(screen.getByTestId('host-controls')).toBe(controls)
    expect(screen.getByTestId('host-output')).toBe(output)
    expect(screen.getByTestId('host-output').textContent).toBe('done result')
  })

  it('keeps a falsy empty-string output instead of showing the empty label', () => {
    render(<Playground title="Prompt lab" output="" />)

    const outputRegion = screen.getByRole('region', { name: 'Output' })
    expect(outputRegion).toBeEmptyDOMElement()
    expect(screen.queryByText('No output yet')).toBeNull()
  })

  it('gives each status its own word, icon and chip token', () => {
    const { rerender } = render(<Playground title="Prompt lab" status="idle" />)
    const seen: string[] = []
    const icons: string[] = []

    for (const status of statuses) {
      rerender(<Playground title="Prompt lab" status={status} />)
      const chip = screen.getByLabelText(`Status: ${words[status]}`)
      expect(within(chip).getByText(words[status])).toBeInTheDocument()
      const icon = chip.querySelector('[aria-hidden="true"]')
      expect(icon).not.toBeNull()
      expect(icon!.outerHTML).toContain('--mt-status-')
      expect(chip.className).toContain('--mt-status-')
      seen.push(words[status])
      icons.push(icon!.outerHTML)
    }
    expect(new Set(seen).size).toBe(4)
    expect(new Set(icons).size).toBe(4)
  })

  it('uses component labels for status, output and actions', async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    const onReset = vi.fn()
    render(
      <Playground
        title="试验台"
        status="error"
        onRun={onRun}
        onReset={onReset}
        labels={{
          statusLabel: '状态',
          statusError: '失败',
          outputLabel: '结果',
          run: '运行',
          reset: '清空',
        }}
      />,
    )

    expect(screen.getByLabelText('状态: 失败')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '结果' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '运行' }))
    await user.click(screen.getByRole('button', { name: '清空' }))
    expect(onRun).toHaveBeenCalledTimes(1)
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('merges className and forwards div attributes and the ref', () => {
    const ref = { current: null as HTMLDivElement | null }
    render(<Playground title="Prompt lab" ref={ref} className="custom-panel" data-testid="shell" />)

    const panel = screen.getByTestId('shell')
    expect(panel).toBe(ref.current)
    expect(panel.className).toContain('custom-panel')
  })

  it('has no axe violations', async () => {
    const { container } = render(
      <Playground title="Prompt lab" description="Try a request" status="running" output="result" />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders on the server without window or document', () => {
    expect(() =>
      renderToString(
        <Playground title="Prompt lab" controls="temperature 0" output="host result" status="done" />,
      ),
    ).not.toThrow()
  })
})
