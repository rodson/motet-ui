import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { RequestLog, type RequestLogEntry } from '../../src/components/console/request-log'

const entries: RequestLogEntry[] = [
  {
    id: 'r1',
    timestamp: '12:00:01',
    method: 'GET',
    path: '/v1/models',
    status: 'success',
    latencyMs: 120,
    tokens: 42,
    detail: 'ok',
  },
  {
    id: 'r2',
    timestamp: '12:00:02',
    method: 'POST',
    path: '/v1/chat',
    status: 'error',
    latencyMs: 900,
    detail: '<img src=x onerror="alert(1)">\n<script>window.bad = true</script>',
  },
  { id: 'r3', timestamp: '12:00:03', method: 'GET', status: 'running', latencyMs: 30 },
  { id: 'r4', timestamp: '12:00:04', method: 'DELETE', status: 'warning', latencyMs: 250 },
]

// The detail pane is a second <tr> without tabindex; only data rows are counted.
const bodyRows = () =>
  within(screen.getByRole('grid'))
    .getAllByRole('row')
    .filter((row) => row.matches('tr[tabindex]'))
const rowFor = (timestamp: string) => {
  const row = bodyRows().find((r) => within(r).queryByText(timestamp))
  if (!row) throw new Error(`row for ${timestamp} not found`)
  return row
}

describe('RequestLog', () => {
  it('renders a semantic table with timestamp, method and status for every entry', () => {
    render(<RequestLog entries={entries} />)

    expect(screen.getByRole('grid')).toBeInTheDocument()
    // aria-selected is only exposed on rows of a grid, never of a plain table.
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getAllByRole('columnheader')).toHaveLength(6)
    expect(bodyRows()).toHaveLength(4)
    for (const entry of entries) {
      const row = rowFor(entry.timestamp)
      expect(within(row).getByText(entry.timestamp)).toBeInTheDocument()
      expect(within(row).getByText(entry.method)).toBeInTheDocument()
      const label = entry.status[0].toUpperCase() + entry.status.slice(1)
      expect(within(row).getByLabelText(`Status: ${label}`)).toBeInTheDocument()
    }
  })

  it('gives each status chip visible text, an aria-label, an aria-hidden icon and token styles', () => {
    render(<RequestLog entries={entries} />)

    for (const [status, bg] of [
      ['Success', '--mt-status-success-bg'],
      ['Warning', '--mt-status-warning-bg'],
      ['Error', '--mt-status-danger-bg'],
      ['Running', '--mt-status-reasoning-bg'],
    ] as const) {
      const chip = screen.getByLabelText(`Status: ${status}`)
      expect(chip).toHaveAttribute('aria-label', `Status: ${status}`)
      expect(within(chip).getByText(status)).toBeInTheDocument()
      expect(chip.querySelector('[aria-hidden="true"]')).not.toBeNull()
      expect(chip.className).toContain(bg)
      expect(within(chip).getByText(status).className).toContain('--mt-text-')
    }
  })

  it('puts the full filter row above the table', () => {
    const { container } = render(<RequestLog entries={entries} />)

    const toolbar = container.querySelector('.motet-toolbar-row')
    expect(toolbar).not.toBeNull()
    const group = within(toolbar as HTMLElement).getByRole('group', { name: 'Filter by status' })
    expect(within(group).getAllByRole('button')).toHaveLength(5)
    expect((toolbar as HTMLElement).compareDocumentPosition(screen.getByRole('grid')) &
      Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('lets a controlled statusFilter show only matching rows', () => {
    render(<RequestLog entries={entries} statusFilter="error" />)

    expect(bodyRows()).toHaveLength(1)
    expect(screen.getByText('12:00:02')).toBeInTheDocument()
    expect(screen.queryByText('12:00:01')).toBeNull()
  })

  it('reports filter clicks without changing a controlled filter by itself', async () => {
    const user = userEvent.setup()
    const onStatusFilterChange = vi.fn()
    const { rerender } = render(
      <RequestLog entries={entries} statusFilter="error" onStatusFilterChange={onStatusFilterChange} />,
    )

    await user.click(screen.getByRole('button', { name: 'Success' }))
    expect(onStatusFilterChange).toHaveBeenCalledWith('success')
    expect(screen.getByRole('button', { name: 'Error' })).toHaveAttribute('aria-pressed', 'true')
    expect(bodyRows()).toHaveLength(1)

    rerender(<RequestLog entries={entries} statusFilter="success" />)
    expect(bodyRows()).toHaveLength(1)
    expect(screen.getByText('12:00:01')).toBeInTheDocument()
  })

  it('shows the empty state when a filter has no matches', async () => {
    const user = userEvent.setup()
    render(<RequestLog entries={[entries[0]]} emptyLabel="No matching requests" />)

    await user.click(screen.getByRole('button', { name: 'Error' }))
    expect(screen.getByRole('button', { name: 'Error' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('No matching requests')).toBeInTheDocument()
    expect(screen.queryByRole('grid')).toBeNull()
    expect(screen.queryByText('12:00:01')).toBeNull()
  })

  it('changes its own filter when uncontrolled', async () => {
    const user = userEvent.setup()
    render(<RequestLog entries={entries} />)

    await user.click(screen.getByRole('button', { name: 'Running' }))
    expect(screen.getByRole('button', { name: 'Running' })).toHaveAttribute('aria-pressed', 'true')
    expect(bodyRows()).toHaveLength(1)
    expect(screen.getByText('12:00:03')).toBeInTheDocument()
  })

  it('reports row clicks but keeps a controlled selectedId unchanged', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<RequestLog entries={entries} selectedId="r1" onSelect={onSelect} />)

    await user.click(within(rowFor('12:00:02')).getByText('POST'))
    expect(onSelect).toHaveBeenCalledWith('r2')
    expect(rowFor('12:00:01')).toHaveAttribute('aria-selected', 'true')
    expect(rowFor('12:00:02')).toHaveAttribute('aria-selected', 'false')
    // The open detail pane is an extra row, not an extra selectable data row.
    expect(within(screen.getByRole('grid')).getByText('Detail')).toBeInTheDocument()
    expect(within(screen.getByRole('grid')).getAllByRole('row')).toHaveLength(6)
    expect(bodyRows()).toHaveLength(4)
    expect(bodyRows().every((row) => row.hasAttribute('tabindex'))).toBe(true)
  })

  it('supports keyboard selection on rows', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<RequestLog entries={entries} onSelect={onSelect} />)

    rowFor('12:00:04').focus()
    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledWith('r4')

    rowFor('12:00:03').focus()
    await user.keyboard(' ')
    expect(onSelect).toHaveBeenCalledWith('r3')
  })

  it('expands detail as plain text in a pre without parsing HTML', async () => {
    const user = userEvent.setup()
    const { container } = render(<RequestLog entries={entries} />)

    await user.click(within(rowFor('12:00:02')).getByText('POST'))
    const pre = container.querySelector('pre')
    expect(pre).not.toBeNull()
    expect(pre!.textContent).toContain('<img src=x onerror="alert(1)">')
    expect(pre!.textContent).toContain('<script>window.bad = true</script>')
    expect(pre!.textContent).toBe(entries[1].detail)
    expect(pre!.textContent).not.toContain('…')
    expect(pre!.querySelector('img')).toBeNull()
    expect(pre!.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(pre!.innerHTML).toContain('&lt;img')
  })

  it('leaves detail at the clipping limit byte-for-byte unchanged', () => {
    const detail = 'y'.repeat(2000)
    const { container } = render(
      <RequestLog
        entries={[
          { id: 'edge', timestamp: '12:00:01', method: 'GET', status: 'success', latencyMs: 1, detail },
        ]}
        selectedId="edge"
      />,
    )

    expect(container.querySelector('pre')!.textContent).toBe(detail)
  })

  it('clips an overly long detail and marks the clip without showing the removed tail', () => {
    const tail = 'TAIL'.repeat(20)
    const long: RequestLogEntry[] = [
      { id: 'long', timestamp: '12:00:01', method: 'GET', status: 'success', latencyMs: 1, detail: 'x'.repeat(2000) + tail },
    ]
    const { container } = render(<RequestLog entries={long} selectedId="long" />)

    const pre = container.querySelector('pre')
    expect(pre).not.toBeNull()
    expect(pre!.textContent!.slice(0, 2000)).toBe('x'.repeat(2000))
    // The truncation marker is a bare '\n…' on its own line, as documented.
    expect(pre!.textContent).toBe('x'.repeat(2000) + '\n…')
    expect(pre!.textContent).not.toContain(tail)
    expect(pre!.textContent!.length).toBeLessThanOrEqual(2002)
    expect(pre!.textContent!.length).toBeGreaterThan(0)
  })

  it('bounds the number of rows for very long entry lists', () => {
    const many: RequestLogEntry[] = Array.from({ length: 200 }, (_, i) => ({
      id: `x${i}`,
      timestamp: `12:00:${i}`,
      method: 'GET',
      status: 'success',
      latencyMs: i,
    }))
    render(<RequestLog entries={many} />)

    expect(bodyRows().length).toBeGreaterThan(0)
    expect(bodyRows().length).toBeLessThanOrEqual(50)
    expect(bodyRows()).toHaveLength(50)
    expect(screen.getByText('50 / 200 requests shown')).toBeInTheDocument()
  })

  it('shows emptyLabel when there are no entries', () => {
    render(<RequestLog entries={[]} emptyLabel="没有请求" />)

    expect(screen.getByText('没有请求')).toBeInTheDocument()
    expect(screen.queryByRole('grid')).toBeNull()
  })

  it('uses component labels for filters and status text', () => {
    render(
      <RequestLog
        entries={entries}
        labels={{ filterAll: '全部', columnStatus: '状态', statusError: '失败' }}
      />,
    )

    expect(screen.getByRole('button', { name: '全部' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: '状态' })).toBeInTheDocument()
    expect(screen.getByLabelText('状态: 失败')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const { container } = render(<RequestLog entries={entries} selectedId="r1" />)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders on the server without window or document', () => {
    expect(() => renderToString(<RequestLog entries={entries} />)).not.toThrow()
  })
})

describe('RequestLog renderDetail', () => {
  it('renders a host-owned body with the clipped text, falling back to the built-in pre', () => {
    const long = 'x'.repeat(2000) + 'TAIL'
    const entry: RequestLogEntry = {
      id: 'long',
      timestamp: '12:00:01',
      method: 'GET',
      status: 'success',
      latencyMs: 1,
      detail: long,
    }
    const renderDetail = vi.fn((current: RequestLogEntry, clippedText: string) => (
      <div data-testid="custom-detail">
        {current.id}:{clippedText.length}
      </div>
    ))
    const { container, rerender } = render(
      <RequestLog entries={[entry]} selectedId="long" renderDetail={renderDetail} />,
    )
    expect(screen.getByTestId('custom-detail')).toHaveTextContent('long:2002')
    expect(renderDetail).toHaveBeenCalledWith(entry, 'x'.repeat(2000) + '\n…')
    expect(container.querySelector('pre')).toBeNull()

    rerender(<RequestLog entries={[entry]} selectedId="long" renderDetail={() => undefined} />)
    expect(container.querySelector('pre')!.textContent).toBe('x'.repeat(2000) + '\n…')
    expect(screen.queryByTestId('custom-detail')).toBeNull()
  })
})
