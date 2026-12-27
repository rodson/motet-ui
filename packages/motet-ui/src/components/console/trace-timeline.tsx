'use client'

import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { forwardRef, useId, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { useControllableState } from '../../lib/use-controllable-state'
import { cn } from '../../lib/utils'
import { labelCopy, type LabelCopy } from '../../lib/label-copy'

export type TraceSpanStatus = 'done' | 'error' | 'running'
export type TraceTimelineView = 'chart' | 'table'

export interface TraceSpan {
  id: string
  label: string
  startMs: number
  durationMs: number
  status?: TraceSpanStatus
  meta?: string
}

export interface TraceTimelineLabels {
  chart?: string
  table?: string
  viewLabel?: string
  statusLabel?: string
  statusDone?: string
  statusError?: string
  statusRunning?: string
  columnLabel?: string
  columnStart?: string
  columnDuration?: string
  columnStatus?: string
  columnMeta?: string
  /** Short note after `visible / total` when the list is bounded. */
  truncated?: string
}

export interface TraceTimelineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  spans: TraceSpan[]
  /** Minimum time axis in ms; the axis extends to the latest plotted span end. */
  durationMs?: number
  selectedId?: string
  onSelectSpan?: (id: string) => void
  view?: TraceTimelineView
  onViewChange?: (view: TraceTimelineView) => void
  labels?: TraceTimelineLabels
  emptyLabel?: ReactNode
}

const MAX_VISIBLE_SPANS = 50
const TICKS = [0, 0.25, 0.5, 0.75, 1] as const

const DEFAULT_LABELS: Required<TraceTimelineLabels> = {
  chart: 'Chart',
  table: 'Table',
  viewLabel: 'View',
  statusLabel: 'Status',
  statusDone: 'Done',
  statusError: 'Error',
  statusRunning: 'Running',
  columnLabel: 'Span',
  columnStart: 'Start',
  columnDuration: 'Duration',
  columnStatus: 'Status',
  columnMeta: 'Meta',
  truncated: 'spans shown',
}

// Status tokens paint only the icon / chip; the word always wears a text token.
const STATUS: Record<
  TraceSpanStatus,
  { Icon: typeof Check; bg: string; icon: string; key: keyof TraceTimelineLabels }
> = {
  done: {
    Icon: Check,
    bg: 'bg-[var(--mt-status-success-bg)]',
    icon: 'text-[var(--mt-status-success)]',
    key: 'statusDone',
  },
  error: {
    Icon: AlertCircle,
    bg: 'bg-[var(--mt-status-danger-bg)]',
    icon: 'text-[var(--mt-status-danger)]',
    key: 'statusError',
  },
  running: {
    Icon: Loader2,
    bg: 'bg-[var(--mt-status-reasoning-bg)]',
    icon: 'text-[var(--mt-status-reasoning)]',
    key: 'statusRunning',
  },
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'
const cellPad = 'py-2.5 px-3'

/** Non-finite or negative input never reaches a percentage style. */
function safe(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

/** Readouts show the value the host passed; geometry alone is clamped. */
function displayMs(value: number): string {
  return Number.isFinite(value) ? `${value} ms` : '—'
}

/** Two huge finite values can overflow their sum; the caller clamps that end. */
function spanEnd(span: TraceSpan): number {
  return safe(span.startMs) + safe(span.durationMs)
}

/** A direct label can only be as wide as a short readout; longer ones live in the tooltip / table. */
const MAX_DIRECT_LABEL_LENGTH = 12

interface Geometry {
  left: number
  width: number
  end: number
}

/** Percent of the axis reserved for a mark whose start clamped to the edge. */
const MIN_EDGE_WIDTH_PERCENT = 2

/** `total` is finite, so an overflowing end clamps to the axis edge, never NaN. */
function geometry(span: TraceSpan, total: number): Geometry {
  const endValue = spanEnd(span)
  const left = clampPercent((safe(span.startMs) / total) * 100)
  const end = clampPercent((endValue / total) * 100)
  // Two huge finite values can overflow their sum, clamping both ends to 100.
  // Back that overflowing mark off the edge so it stays visible instead of zero-width;
  // a finite span ending exactly at the axis end keeps its zero-width geometry.
  if (left === 100 && end === 100 && !Number.isFinite(endValue)) {
    return { left: 100 - MIN_EDGE_WIDTH_PERCENT, end, width: MIN_EDGE_WIDTH_PERCENT }
  }
  return { left, end, width: Math.max(0, end - left) }
}

function statusWord(span: TraceSpan, text: LabelCopy<keyof TraceTimelineLabels>): string {
  return span.status ? text(STATUS[span.status].key) : '—'
}

/** The one status marker: a status-token icon plus a text-token word. */
function StatusChip({
  span,
  text,
}: {
  span: TraceSpan
  text: LabelCopy<keyof TraceTimelineLabels>
}) {
  const word = statusWord(span, text)
  if (!span.status) {
    return <span className="text-[11px] text-[var(--mt-text-tertiary)]">{word}</span>
  }
  const { Icon, bg, icon } = STATUS[span.status]
  return (
    <span
      role="img"
      aria-label={`${text('statusLabel')}: ${word}`}
      className={cn('inline-flex items-center gap-1 rounded-full px-1.5 py-0.5', bg)}
    >
      <Icon className={cn('h-3 w-3', icon)} aria-hidden="true" />
      <span className="text-[11px] text-[var(--mt-text-primary)]">{word}</span>
    </span>
  )
}

export const TraceTimeline = forwardRef<HTMLDivElement, TraceTimelineProps>(function TraceTimeline(
  {
    spans,
    durationMs,
    selectedId: selectedIdProp,
    onSelectSpan,
    view: viewProp,
    onViewChange,
    labels,
    emptyLabel = 'No spans',
    className,
    ...props
  },
  ref,
) {
  const [view, setView] = useControllableState<TraceTimelineView>({
    value: viewProp,
    defaultValue: 'chart',
    onChange: onViewChange,
  })
  const [selectedId, setSelectedId] = useControllableState<string>({
    value: selectedIdProp,
    defaultValue: '',
    onChange: (next) => onSelectSpan?.(next),
  })
  // Hover and keyboard focus can point at different marks; focus survives a mouse leave.
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const activeId = hoveredId ?? focusedId
  const tooltipId = useId()
  const text = labelCopy(labels, DEFAULT_LABELS)

  // The chart is bounded; the table twin below draws every span.
  const visible = spans.slice(0, MAX_VISIBLE_SPANS)
  // An overflowing sum is not a finite window; that span clamps to the axis edge.
  const derivedTotal = visible.reduce(
    (max, span) => Math.max(max, Number.isFinite(spanEnd(span)) ? spanEnd(span) : 0),
    0,
  )
  const provided = durationMs !== undefined && Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 0
  // A short `durationMs` is a minimum window, never a silent clip of the marks.
  const total = Math.max(1, provided, derivedTotal)
  const activeSpan = visible.find((span) => span.id === activeId)
  const activeStatus = activeSpan?.status ? STATUS[activeSpan.status] : undefined
  // Selective direct label: one number, for the selection or the longest span.
  const labelled =
    visible.find((span) => span.id === selectedId) ??
    visible.reduce<TraceSpan | undefined>(
      (longest, span) =>
        !longest || safe(span.durationMs) > safe(longest.durationMs) ? span : longest,
      undefined,
    )

  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, id: string) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setSelectedId(id)
    }
  }

  const headers: { key: keyof TraceTimelineLabels; label: string }[] = [
    { key: 'columnLabel', label: text('columnLabel') },
    { key: 'columnStart', label: text('columnStart') },
    { key: 'columnDuration', label: text('columnDuration') },
    { key: 'columnStatus', label: text('columnStatus') },
    { key: 'columnMeta', label: text('columnMeta') },
  ]

  return (
    <div ref={ref} className={cn('flex flex-col gap-3 w-full', className)} {...props}>
      <div className="motet-toolbar-row flex justify-between gap-3">
        <div role="group" aria-label={text('viewLabel')} className="flex flex-wrap items-center gap-1">
          {(['chart', 'table'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={cn(
                'inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                focusRing,
                view === option
                  ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border-transparent'
                  : 'bg-[var(--mt-bg-surface)] text-[var(--mt-text-secondary)] border-[var(--mt-border-default)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)]',
              )}
            >
              {text(option)}
            </button>
          ))}
        </div>
      </div>

      {view === 'table' ? (
        <div className="overflow-x-auto rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]">
          <table role="grid" className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)]">
                {headers.map(({ key, label }) => (
                  <th
                    key={key}
                    scope="col"
                    className={cn(
                      'text-[11px] font-medium uppercase tracking-wider text-[var(--mt-text-tertiary)] whitespace-nowrap',
                      cellPad,
                    )}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--mt-border-subtle)]">
              {spans.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className={cn('text-center text-[13px] text-[var(--mt-text-secondary)]', cellPad)}
                  >
                    {emptyLabel}
                  </td>
                </tr>
              ) : (
                spans.map((span) => (
                  <tr
                    key={span.id}
                    tabIndex={0}
                    aria-selected={span.id === selectedId}
                    onClick={() => setSelectedId(span.id)}
                    onKeyDown={(event) => handleRowKeyDown(event, span.id)}
                    className={cn(
                      'cursor-pointer transition-colors',
                      focusRing,
                      span.id === selectedId
                        ? 'bg-[var(--mt-bg-subtle)]'
                        : 'hover:bg-[var(--mt-bg-elevated)]',
                    )}
                  >
                    <td className={cn('text-[13px] break-words text-[var(--mt-text-primary)]', cellPad)}>
                      {span.label}
                    </td>
                    <td
                      className={cn(
                        'font-mono text-[11px] tabular-nums whitespace-nowrap text-[var(--mt-text-secondary)]',
                        cellPad,
                      )}
                    >
                      {displayMs(span.startMs)}
                    </td>
                    <td
                      className={cn(
                        'font-mono text-[11px] tabular-nums whitespace-nowrap text-[var(--mt-text-secondary)]',
                        cellPad,
                      )}
                    >
                      {displayMs(span.durationMs)}
                    </td>
                    <td className={cellPad}>
                      <StatusChip span={span} text={text} />
                    </td>
                    <td className={cn('text-[11px] break-words text-[var(--mt-text-secondary)]', cellPad)}>
                      {span.meta ?? '—'}
                    </td>
                  </tr>
              )))}
            </tbody>
          </table>
        </div>
      ) : spans.length === 0 ? (
        <div className="rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-4 py-6 text-center text-[13px] text-[var(--mt-text-secondary)]">
          {emptyLabel}
        </div>
      ) : (
        // gap-0.5 is the 2px surface gap between adjacent rows of bars.
        <div className="flex flex-col gap-0.5">
          {visible.map((span) => {
            const { left, width, end } = geometry(span, total)
            const selected = span.id === selectedId
            const active = span.id === activeId
            const directLabel = displayMs(span.durationMs)
            // Inline CSS must not receive a tiny float in exponent notation.
            const labelEnd = Number(end.toFixed(3))
            return (
              <div key={span.id} className="flex min-h-7 items-stretch gap-3">
                <div className="flex w-32 shrink-0 min-w-0 flex-col justify-center gap-0.5 py-1">
                  <span className="text-[11px] break-words text-[var(--mt-text-primary)]">{span.label}</span>
                  <StatusChip span={span} text={text} />
                </div>
                <div className="motet-plot-container relative flex-1 min-w-0 min-h-7">
                  {/* Solid 1px hairlines, one step off the surface, on one shared axis.
                      The last one sits inside the plot instead of drawing 1px past it. */}
                  {TICKS.map((tick) => (
                    <div
                      key={tick}
                      data-mt-gridline
                      aria-hidden="true"
                      style={{ left: tick === 1 ? 'calc(100% - 1px)' : `${tick * 100}%` }}
                      className="pointer-events-none absolute inset-y-0 w-px bg-[var(--mt-border-default)]"
                    />
                  ))}
                  <span
                    data-mt-span-id={span.id}
                    className={cn(
                      'absolute top-1/2 h-4 -translate-y-1/2 rounded-r-[4px] bg-[var(--mt-bg-active)]',
                      active && 'brightness-125',
                    )}
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                  {/* One number, at the bar end while there is room; on narrow plots
                      the .motet-* class drops it to the tooltip / table twin. */}
                  {labelled?.id === span.id && directLabel.length <= MAX_DIRECT_LABEL_LENGTH && (
                    <span
                      data-mt-direct-label
                      className="motet-axis-direct-label pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap bg-[var(--mt-bg-surface)] px-1 text-[11px] text-[var(--mt-text-primary)]"
                      style={
                        labelEnd > 70
                          ? { right: `calc(${Number((100 - labelEnd).toFixed(3))}% + 4px)` }
                          : { left: `calc(${labelEnd}% + 4px)` }
                      }
                    >
                      {directLabel}
                    </span>
                  )}
                  {/* Transparent hit area: -1px on each edge covers half the 2px gap,
                      so pointer travel between marks never drops the tooltip.
                      Its left anchor is capped so the 24px minimum stays inside the plot. */}
                  <button
                    type="button"
                    data-mt-hit-id={span.id}
                    aria-pressed={selected}
                    aria-label={`${span.label}, ${displayMs(span.startMs)} start, ${displayMs(span.durationMs)} duration, ${statusWord(span, text)}`}
                    aria-describedby={active ? tooltipId : undefined}
                    onClick={() => setSelectedId(span.id)}
                    onMouseEnter={() => setHoveredId(span.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setFocusedId(span.id)}
                    onBlur={() => setFocusedId(null)}
                    style={{ left: `min(${left}%, calc(100% - 24px))`, width: `${width}%` }}
                    className={cn(
                      'absolute -top-px -bottom-px min-h-[24px] min-w-[24px] cursor-pointer rounded-r-[4px]',
                      focusRing,
                    )}
                  />
                </div>
              </div>
            )
          })}
          <div className="flex gap-3">
            <div className="w-32 shrink-0" />
            <div
              data-mt-axis
              className="motet-plot-container relative h-5 min-w-0 flex-1 font-mono text-[11px] tabular-nums text-[var(--mt-text-secondary)]"
            >
              {/* Five ticks stay in the DOM, but the 25% / 75% labels are
                  deprioritized on narrow plots; 0 / 50 / 100 and the table twin
                  carry the rest. No label is ever clipped or hidden by overflow. */}
              {TICKS.map((tick, index) => (
                <span
                  key={tick}
                  data-mt-axis-tick
                  style={{ left: `${tick * 100}%` }}
                  className={cn(
                    'absolute top-1 whitespace-nowrap',
                    index === 0 ? '' : index === TICKS.length - 1 ? '-translate-x-full' : '-translate-x-1/2',
                    (index === 1 || index === TICKS.length - 2) && 'motet-axis-tick-detail',
                  )}
                >
                  {Math.round(total * tick)} ms
                </span>
              ))}
            </div>
          </div>
          {/* Reserved readable region: values lead, the name and status follow. */}
          <div className="min-h-12 rounded-lg border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-surface)] px-3 py-2">
            {activeSpan && (
              <div id={tooltipId} role="tooltip" className="flex flex-col gap-0.5">
                <span className="font-mono text-[13px] tabular-nums text-[var(--mt-text-primary)]">
                  {`${displayMs(activeSpan.durationMs)} · ${displayMs(activeSpan.startMs)}`}
                </span>
                <span className="text-[11px] break-words text-[var(--mt-text-secondary)]">
                  {activeSpan.label}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--mt-text-tertiary)]">
                  {activeStatus && (
                    <activeStatus.Icon
                      className={cn('h-3 w-3 shrink-0', activeStatus.icon)}
                      aria-hidden="true"
                    />
                  )}
                  {`${statusWord(activeSpan, text)}${activeSpan.meta ? ` · ${activeSpan.meta}` : ''}`}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Only the chart is bounded; the table twin has every row. */}
      {view === 'chart' && spans.length > visible.length && (
        <div className="text-[11px] text-[var(--mt-text-tertiary)]">
          {visible.length} / {spans.length} {text('truncated')}
        </div>
      )}
    </div>
  )
})
