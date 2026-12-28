import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { TraceTimeline, type TraceSpan } from '../../src/components/console/trace-timeline'

const spans: TraceSpan[] = [
  { id: 's1', label: 'Load model', startMs: 0, durationMs: 60, status: 'done', meta: 'gpt-5' },
  {
    id: 's2',
    label: 'Tool call',
    startMs: 40,
    durationMs: 120,
    status: 'error',
    meta: 'timeout',
  },
  { id: 's3', label: 'Stream', startMs: 100, durationMs: 60, status: 'running' },
]

const bars = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-mt-span-id]'))
const hitFor = (container: HTMLElement, id: string) =>
  container.querySelector<HTMLElement>(`[data-mt-hit-id="${id}"]`)
const tooltipText = () => screen.getByRole('tooltip').textContent ?? ''

describe('TraceTimeline', () => {
  it('draws one shared time axis and one percentage-positioned bar per span', () => {
    const { container } = render(<TraceTimeline spans={spans} />)

    const axis = container.querySelector('[data-mt-axis]')
    expect(axis).not.toBeNull()
    expect(within(axis as HTMLElement).getAllByText(/ms$/)).toHaveLength(5)
    expect((axis as HTMLElement).className).toContain('tabular-nums')

    const grid = Array.from(container.querySelectorAll<HTMLElement>('[data-mt-gridline]'))
    expect(grid.length).toBeGreaterThan(0)
    for (const line of grid) {
      expect(line.className).toContain('w-px')
      expect(line.className).not.toContain('dashed')
      expect(line.className).toContain('--mt-border-')
    }

    expect(bars(container)).toHaveLength(3)
    for (const bar of bars(container)) {
      expect(bar.className).toContain('h-4')
      expect(bar.className).toContain('rounded-r-[4px]')
      expect(bar.className).toContain('--mt-bg-active')
      expect(bar.className).not.toContain('rounded-l')
      const left = Number.parseFloat(bar.style.left)
      const width = Number.parseFloat(bar.style.width)
      expect(Number.isFinite(left)).toBe(true)
      expect(Number.isFinite(width)).toBe(true)
      expect(left).toBeGreaterThanOrEqual(0)
      expect(width).toBeGreaterThanOrEqual(0)
      expect(left + width).toBeLessThanOrEqual(100.001)
      expect(bar.style.left).toContain('%')
      expect(bar.style.width).toContain('%')
    }
    expect(container.innerHTML).not.toContain('NaN')
    // One series: no legend, and exactly one direct number (the extreme).
    expect(container.querySelector('[data-mt-legend]')).toBeNull()
    expect(container.querySelectorAll('[data-mt-direct-label]')).toHaveLength(1)
    expect(container.querySelector('[data-mt-direct-label]')!.textContent).toBe('120 ms')
  })

  it('shows the same tooltip on hover and on keyboard focus, as text nodes', async () => {
    const user = userEvent.setup()
    const unsafe = '<img src=x onerror="alert(1)">'
    const data: TraceSpan[] = [{ ...spans[1], label: unsafe }]
    const { container } = render(<TraceTimeline spans={data} durationMs={200} />)

    const hit = hitFor(container, 's2')!
    await user.hover(hit)
    const hovered = tooltipText()
    expect(hovered).toContain(unsafe)
    expect(hovered).toContain('40 ms')
    expect(hovered).toContain('120 ms')
    expect(hovered).toContain('Error')
    expect(hovered).toContain('timeout')
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip.innerHTML).toContain('&lt;img')
    expect(container.querySelector('img')).toBeNull()
    expect(hit.getAttribute('aria-describedby')).toBe(tooltip.id)

    await user.unhover(hit)
    expect(screen.queryByRole('tooltip')).toBeNull()
    act(() => hit.focus())
    expect(tooltipText()).toBe(hovered)
    expect(hit.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip').id)
    fireEvent.blur(hit)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('puts the status-token icon beside the tooltip status word, with the word still visible', async () => {
    const user = userEvent.setup()
    const { container } = render(<TraceTimeline spans={spans} />)

    await user.hover(hitFor(container, 's2')!)
    const tooltip = screen.getByRole('tooltip')
    const word = within(tooltip).getByText(/Error/)
    expect(word.className).toContain('--mt-text-')
    const icon = tooltip.querySelector('[aria-hidden="true"]')
    expect(icon).not.toBeNull()
    expect(icon!.outerHTML).toContain('--mt-status-danger')
    expect(tooltip.querySelector('img')).toBeNull()
  })

  it('gives every mark a hit area of at least 24px in both directions', () => {
    const { container } = render(
      <div className="motet">
        <TraceTimeline spans={spans} />
      </div>,
    )

    for (const span of spans) {
      const hit = hitFor(container, span.id)!
      expect(hit.className).toContain('min-h-[24px]')
      expect(hit.className).toContain('min-w-[24px]')
      expect(getComputedStyle(hit).minHeight).toBe('24px')
      expect(getComputedStyle(hit).minWidth).toBe('24px')
    }
  })

  it('spans each hit area over the row plus half the 2px surface gap', () => {
    const { container } = render(
      <div className="motet">
        <TraceTimeline spans={spans} />
      </div>,
    )

    for (const span of spans) {
      const hit = hitFor(container, span.id)!
      const plot = hit.parentElement!
      const chart = plot.parentElement!.parentElement!
      expect(plot.className).toContain('min-h-7')
      expect(chart.className).toContain('gap-0.5')
      // -1px on each edge is half of the 2px gap: adjacent hit areas touch.
      expect(hit.className).toContain('-top-px')
      expect(hit.className).toContain('-bottom-px')
      expect(getComputedStyle(hit).top).toBe('-1px')
      expect(getComputedStyle(hit).bottom).toBe('-1px')
      expect(getComputedStyle(hit).minHeight).toBe('24px')
    }
    expect(bars(container)[0].className).toContain('h-4')
  })

  it('deprioritizes crowded labels on narrow plots without clipping any text', () => {
    const { container } = render(<TraceTimeline spans={spans} />)
    const axis = container.querySelector<HTMLElement>('[data-mt-axis]')!
    const ticks = Array.from(axis.querySelectorAll<HTMLElement>('[data-mt-axis-tick]'))
    // Five gridlines and five ticks stay in the DOM; only 25% / 75% go on narrow plots.
    expect(ticks).toHaveLength(5)
    const detail = ticks.filter((tick) => tick.className.includes('motet-axis-tick-detail'))
    expect(detail).toHaveLength(2)
    expect(detail.map((tick) => tick.style.left)).toEqual(['25%', '75%'])
    expect(ticks.filter((tick) => !tick.className.includes('motet-axis-tick-detail')).map((t) => t.style.left)).toEqual([
      '0%',
      '50%',
      '100%',
    ])
    const direct = container.querySelector<HTMLElement>('[data-mt-direct-label]')!
    expect(direct.className).toContain('motet-axis-direct-label')
    // An end past 70% anchors to the plot's right edge, not to a translated left
    // edge that can spill out of a narrow plot.
    expect(direct.style.right).toBe('calc(0% + 4px)')
    expect(direct.style.left).toBe('')
    for (const label of [...ticks, direct]) {
      expect(label.className).not.toContain('overflow-hidden')
      expect(label.className).toContain('whitespace-nowrap')
    }

    // The responsive switch rides on namespaced classes in base.css (Ruling 78),
    // so registry copies get it from the generated theme item too. The query is
    // measured on each plot's width, not on the viewport.
    const base = readFileSync(join(process.cwd(), 'src/styles/base.css'), 'utf8')
    expect(base).toMatch(/\.motet-axis-tick-detail\s*\{[^}]*display:\s*none/)
    expect(base).toMatch(/\.motet-axis-direct-label\s*\{[^}]*display:\s*none/)
    expect(base).toMatch(/\.motet-plot-container\s*\{[^}]*container-type:\s*inline-size/)
    const wide = base.match(/@container \(min-width: 28rem\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
    expect(wide).toMatch(/\.motet-axis-tick-detail\s*\{[^}]*display:\s*inline/)
    expect(wide).toMatch(/\.motet-axis-direct-label\s*\{[^}]*display:\s*inline/)
    expect(base).not.toMatch(/@media \(min-width: 40rem\)\s*\{[\s\S]*?\.motet-axis-/)
    // Both the per-span plots and the axis row are their own inline-size containers.
    const plots = Array.from(container.querySelectorAll<HTMLElement>('.motet-plot-container'))
    expect(plots.length).toBeGreaterThan(1)
    expect(container.querySelector('[data-mt-axis]')).toHaveClass('motet-plot-container')
  })

  it('keeps all five gridlines inside the plot edge', () => {
    const { container } = render(<TraceTimeline spans={spans} />)
    const plot = container.querySelector<HTMLElement>('[data-mt-hit-id="s1"]')!.parentElement!
    const lines = Array.from(plot.querySelectorAll<HTMLElement>('[data-mt-gridline]'))
    expect(lines).toHaveLength(5)
    expect(lines[4].style.left).toBe('calc(100% - 1px)')
  })

  it('clamps geometry and keeps a finite axis when two finite values overflow their sum', () => {
    const huge = Number.MAX_VALUE
    const data: TraceSpan[] = [
      { id: 'overflow', label: 'Overflow', startMs: huge, durationMs: huge },
      { id: 'small', label: 'Small', startMs: 0, durationMs: 10 },
    ]
    const { container } = render(<TraceTimeline spans={data} />)

    expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
    expect(container.querySelector('[data-mt-axis]')!.textContent).not.toMatch(/NaN|Infinity/)
    for (const bar of bars(container)) {
      const left = Number.parseFloat(bar.style.left)
      const width = Number.parseFloat(bar.style.width)
      expect(Number.isFinite(left)).toBe(true)
      expect(Number.isFinite(width)).toBe(true)
      expect(left + width).toBeLessThanOrEqual(100.001)
    }
    // The long readout moves to the tooltip / table twin, never into a clipped label.
    expect(container.querySelectorAll('[data-mt-direct-label]')).toHaveLength(0)
  })

  it('gives a huge-value mark clamped to the axis edge a minimum width', () => {
    const huge = Number.MAX_VALUE
    const data: TraceSpan[] = [
      { id: 'overflow', label: 'Overflow', startMs: huge, durationMs: huge },
      { id: 'small', label: 'Small', startMs: 0, durationMs: 10 },
    ]
    const { container } = render(<TraceTimeline spans={data} />)

    expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
    expect(container.querySelector('[data-mt-axis]')!.textContent).not.toMatch(/NaN|Infinity/)
    const bar = bars(container).find((mark) => mark.dataset.mtSpanId === 'overflow')!
    const left = Number.parseFloat(bar.style.left)
    const width = Number.parseFloat(bar.style.width)
    expect(Number.isFinite(left)).toBe(true)
    expect(Number.isFinite(width)).toBe(true)
    // A zero-width mark at left:100% would be invisible; back it off inside the axis.
    expect(width).toBeGreaterThanOrEqual(2)
    expect(left).toBeGreaterThan(0)
    expect(left + width).toBeGreaterThan(99.999)
    expect(left + width).toBeLessThanOrEqual(100.001)
    expect(bar.style.left).toContain('%')
    expect(bar.style.width).toContain('%')
    const hit = hitFor(container, 'overflow')!
    expect(hit.getAttribute('style')).not.toMatch(/NaN|Infinity/)
    // The transparent hit area must not drift away from the bar geometry.
    expect(hit.getAttribute('style')).toContain('98%')
    expect(hit.getAttribute('style')).toContain('width: 2%')
    // Normal geometry is unchanged.
    expect(bars(container).find((mark) => mark.dataset.mtSpanId === 'small')!.style.left).toBe('0%')
    expect(bars(container).find((mark) => mark.dataset.mtSpanId === 'small')!.style.width).toBe('100%')
  })

  it('keeps a finite zero-duration span at the axis edge zero-width', () => {
    const data: TraceSpan[] = [
      { id: 'first', label: 'First', startMs: 0, durationMs: 10 },
      { id: 'edge', label: 'Edge', startMs: 10, durationMs: 0 },
    ]
    const { container } = render(<TraceTimeline spans={data} />)

    const bar = bars(container).find((mark) => mark.dataset.mtSpanId === 'edge')!
    expect(bar.style.left).toBe('100%')
    expect(bar.style.width).toBe('0%')
    expect(hitFor(container, 'edge')!.getAttribute('style')).toContain('width: 0%')
    expect(bars(container).find((mark) => mark.dataset.mtSpanId === 'first')!.style.width).toBe('100%')
  })

  it('keeps the focused mark readable when the pointer leaves another mark', () => {
    const { container } = render(<TraceTimeline spans={spans} />)
    const first = hitFor(container, 's1')!
    const second = hitFor(container, 's2')!

    act(() => first.focus())
    expect(tooltipText()).toContain('Load model')
    fireEvent.mouseEnter(second)
    expect(tooltipText()).toContain('Tool call')
    fireEvent.mouseLeave(second)
    expect(tooltipText()).toContain('Load model')
    fireEvent.blur(first)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('renders a table-view twin carrying every value, with status icon + text', () => {
    const { container } = render(<TraceTimeline spans={spans} view="table" />)

    expect(screen.getByRole('grid')).toBeInTheDocument()
    // The twin is a grid so aria-selected on a row is exposed to screen readers.
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getAllByRole('columnheader')).toHaveLength(5)
    expect(screen.queryByRole('tooltip')).toBeNull()
    const rows = within(screen.getByRole('grid')).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)
    for (const span of spans) {
      const row = rows.find((r) => within(r).queryByText(span.label))!
      expect(within(row).getByText(span.label)).toBeInTheDocument()
      expect(within(row).getByText(`${span.startMs} ms`)).toBeInTheDocument()
      expect(within(row).getByText(`${span.durationMs} ms`)).toBeInTheDocument()
      if (span.meta) expect(within(row).getByText(span.meta)).toBeInTheDocument()
    }
    for (const [word, token] of [
      ['Done', '--mt-status-success'],
      ['Error', '--mt-status-danger'],
      ['Running', '--mt-status-reasoning'],
    ] as const) {
      const chip = container.querySelector<HTMLElement>(`[aria-label="Status: ${word}"]`)!
      expect(chip).not.toBeNull()
      const text = within(chip).getByText(word)
      expect(text.className).toContain('--mt-text-')
      expect(chip.querySelector('[aria-hidden="true"]')!.outerHTML).toContain(token)
    }
  })

  it('uses text tokens and visible words for status in the chart view too', () => {
    const { container } = render(<TraceTimeline spans={spans} />)

    for (const word of ['Done', 'Error', 'Running']) {
      const chip = container.querySelector<HTMLElement>(`[aria-label="Status: ${word}"]`)!
      expect(chip).not.toBeNull()
      expect(within(chip).getByText(word).className).toContain('--mt-text-')
      expect(chip.querySelector('[aria-hidden="true"]')).not.toBeNull()
    }
  })

  it('reports view and selection changes without mutating controlled values', async () => {
    const user = userEvent.setup()
    const onViewChange = vi.fn()
    const onSelectSpan = vi.fn()
    const { container } = render(
      <TraceTimeline
        spans={spans}
        view="chart"
        onViewChange={onViewChange}
        selectedId="s1"
        onSelectSpan={onSelectSpan}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Table' }))
    expect(onViewChange).toHaveBeenCalledWith('table')
    expect(screen.getByRole('button', { name: 'Chart' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('grid')).toBeNull()

    await user.click(hitFor(container, 's2')!)
    expect(onSelectSpan).toHaveBeenCalledWith('s2')
    expect(hitFor(container, 's1')).toHaveAttribute('aria-pressed', 'true')
    expect(hitFor(container, 's2')).toHaveAttribute('aria-pressed', 'false')
  })

  it('changes view and selection by itself when uncontrolled', async () => {
    const user = userEvent.setup()
    const { container } = render(<TraceTimeline spans={spans} />)

    await user.click(hitFor(container, 's3')!)
    expect(hitFor(container, 's3')).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Table' }))
    expect(screen.getByRole('grid')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Table' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('selects a row with the keyboard in the table view', async () => {
    const user = userEvent.setup()
    const onSelectSpan = vi.fn()
    render(<TraceTimeline spans={spans} view="table" onSelectSpan={onSelectSpan} />)

    const rows = within(screen.getByRole('grid')).getAllByRole('row').slice(1)
    rows[2].focus()
    await user.keyboard('{Enter}')
    expect(onSelectSpan).toHaveBeenCalledWith('s3')

    rows[1].focus()
    await user.keyboard(' ')
    expect(onSelectSpan).toHaveBeenCalledWith('s2')
  })

  it('bounds empty, single and 200-span cases without overflow or NaN', () => {
    const empty = render(<TraceTimeline spans={[]} emptyLabel="没有跨度" />)
    expect(screen.getByText('没有跨度')).toBeInTheDocument()
    expect(bars(empty.container)).toHaveLength(0)
    expect(empty.container.innerHTML).not.toContain('NaN')
    empty.unmount()

    const emptyTable = render(<TraceTimeline spans={[]} view="table" emptyLabel="没有跨度" />)
    expect(screen.getByRole('grid')).toBeInTheDocument()
    expect(within(screen.getByRole('grid')).getByText('没有跨度')).toBeInTheDocument()
    emptyTable.unmount()

    const single = render(<TraceTimeline spans={[{ id: 'only', label: 'Only', startMs: 0, durationMs: 10 }]} />)
    expect(bars(single.container)).toHaveLength(1)
    expect(bars(single.container)[0].style.left).toBe('0%')
    expect(bars(single.container)[0].style.width).toBe('100%')
    single.unmount()

    const many = Array.from({ length: 200 }, (_, i) => ({
      id: `x${i}`,
      label: `Step ${i}`,
      startMs: i % 100,
      durationMs: (i % 7) + 1,
      status: 'done' as const,
    }))
    const { container } = render(<TraceTimeline spans={many} />)
    expect(bars(container).length).toBeGreaterThan(0)
    expect(bars(container).length).toBeLessThanOrEqual(50)
    expect(container.innerHTML).not.toContain('NaN')
    expect(container.textContent).toContain('200')
    for (const bar of bars(container)) {
      expect(Number.parseFloat(bar.style.left) + Number.parseFloat(bar.style.width)).toBeLessThanOrEqual(100.001)
    }
  })

  it('extends the axis so a span beyond the provided window keeps a non-zero-width bar', () => {
    const { container } = render(
      <TraceTimeline
        spans={[{ id: 'long', label: 'Long', startMs: 500, durationMs: 900 }]}
        durationMs={100}
      />,
    )

    expect(container.innerHTML).not.toContain('NaN')
    const bar = bars(container)[0]
    const left = Number.parseFloat(bar.style.left)
    const width = Number.parseFloat(bar.style.width)
    expect(left).toBeGreaterThan(0)
    expect(width).toBeGreaterThan(0)
    expect(left + width).toBeLessThanOrEqual(100.001)
    expect(left + width).toBeGreaterThan(99.999)
    // The axis grew to include the whole span; no clipped / zero-width mark.
    expect(container.querySelector('[data-mt-axis]')!.textContent).toContain('1400 ms')
    expect(container.textContent).toContain('900 ms')
  })

  it('keeps every value readable in the table twin even when the chart is bounded', async () => {
    const user = userEvent.setup()
    const many = Array.from({ length: 200 }, (_, i) => ({
      id: `x${i}`,
      label: `Step ${i}`,
      startMs: i * 10,
      durationMs: (i % 7) + 1,
      status: 'done' as const,
      meta: `meta-${i}`,
    }))
    const { container } = render(<TraceTimeline spans={many} />)

    expect(bars(container).length).toBeLessThanOrEqual(50)
    expect(container.textContent).toContain('50 / 200')
    await user.click(screen.getByRole('button', { name: 'Table' }))

    const rows = within(screen.getByRole('grid')).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(200)
    for (const span of many) {
      const row = rows.find((r) => within(r).queryByText(span.label))!
      expect(within(row).getByText(`${span.startMs} ms`)).toBeInTheDocument()
      expect(within(row).getByText(`${span.durationMs} ms`)).toBeInTheDocument()
      expect(within(row).getByText(span.meta)).toBeInTheDocument()
      expect(within(row).getByText('Done')).toBeInTheDocument()
    }
    expect(container.textContent).not.toContain('50 / 200')
  }, 15_000) // 200 rows × 4 queries: slow under a concurrent `pnpm test` run

  it('uses component labels for the view toggle and status words', () => {
    render(
      <TraceTimeline
        spans={spans}
        labels={{ chart: '时间轴', table: '表格', statusError: '失败', statusLabel: '状态' }}
      />,
    )

    expect(screen.getByRole('button', { name: '时间轴' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '表格' })).toBeInTheDocument()
    expect(document.querySelector('[aria-label="状态: 失败"]')).not.toBeNull()
  })

  it('has no axe violations', async () => {
    const chart = render(<TraceTimeline spans={spans} selectedId="s1" />)
    expect(await axe(chart.container)).toHaveNoViolations()
    chart.unmount()
    const table = render(<TraceTimeline spans={spans} view="table" selectedId="s1" />)
    expect(await axe(table.container)).toHaveNoViolations()
  })

  it('renders on the server without window or document', () => {
    expect(() => renderToString(<TraceTimeline spans={spans} />)).not.toThrow()
    expect(() => renderToString(<TraceTimeline spans={spans} view="table" />)).not.toThrow()
  })
})
