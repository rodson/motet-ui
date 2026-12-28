'use client'

import { AlertCircle, AlertTriangle, Check, Loader2 } from 'lucide-react'
import {
  Fragment,
  forwardRef,
  useMemo,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { useControllableState } from '../../lib/use-controllable-state'
import { cn } from '../../lib/utils'
import { labelCopy } from '../../lib/label-copy'

export type RequestLogStatus = 'success' | 'warning' | 'error' | 'running'
export type RequestLogFilter = RequestLogStatus | 'all'

export interface RequestLogEntry {
  id: string
  timestamp: string
  method: string
  path?: string
  status: RequestLogStatus
  latencyMs: number
  tokens?: number
  detail?: string
}

export interface RequestLogLabels {
  filterAll?: string
  filterSuccess?: string
  filterWarning?: string
  filterError?: string
  filterRunning?: string
  statusSuccess?: string
  statusWarning?: string
  statusError?: string
  statusRunning?: string
  columnTime?: string
  columnMethod?: string
  columnPath?: string
  columnStatus?: string
  columnLatency?: string
  columnTokens?: string
  filterLabel?: string
  detailLabel?: string
  truncated?: string
}

export interface RequestLogProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  entries: RequestLogEntry[]
  selectedId?: string
  onSelect?: (id: string) => void
  statusFilter?: RequestLogFilter
  onStatusFilterChange?: (next: RequestLogFilter) => void
  emptyLabel?: ReactNode
  labels?: RequestLogLabels
  /** Host-owned detail body for the selected row; `clippedText` is the bounded plain text.
   * Returning nothing keeps the built-in `<pre>`. */
  renderDetail?: (entry: RequestLogEntry, clippedText: string) => ReactNode
}

const MAX_VISIBLE_ROWS = 50
const MAX_DETAIL_LENGTH = 2000
// A neutral ellipsis, appended only when detail really exceeded the bound.
const DETAIL_CLIPPED_MARKER = '\n…'

const DEFAULT_LABELS: Required<RequestLogLabels> = {
  filterAll: 'All',
  filterSuccess: 'Success',
  filterWarning: 'Warning',
  filterError: 'Error',
  filterRunning: 'Running',
  statusSuccess: 'Success',
  statusWarning: 'Warning',
  statusError: 'Error',
  statusRunning: 'Running',
  columnTime: 'Time',
  columnMethod: 'Method',
  columnPath: 'Path',
  columnStatus: 'Status',
  columnLatency: 'Latency',
  columnTokens: 'Tokens',
  filterLabel: 'Filter by status',
  detailLabel: 'Detail',
  truncated: 'requests shown',
}

const FILTERS: { value: RequestLogFilter; key: keyof RequestLogLabels }[] = [
  { value: 'all', key: 'filterAll' },
  { value: 'success', key: 'filterSuccess' },
  { value: 'warning', key: 'filterWarning' },
  { value: 'error', key: 'filterError' },
  { value: 'running', key: 'filterRunning' },
]

const STATUS: Record<
  RequestLogStatus,
  { Icon: typeof Check; bg: string; icon: string; key: keyof RequestLogLabels }
> = {
  success: {
    Icon: Check,
    bg: 'bg-[var(--mt-status-success-bg)]',
    icon: 'text-[var(--mt-status-success)]',
    key: 'statusSuccess',
  },
  warning: {
    Icon: AlertTriangle,
    bg: 'bg-[var(--mt-status-warning-bg)]',
    icon: 'text-[var(--mt-status-warning)]',
    key: 'statusWarning',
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
    icon: 'text-[var(--mt-text-secondary)]',
    key: 'statusRunning',
  },
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'
const cellPad = 'py-2.5 px-3'

export const RequestLog = forwardRef<HTMLDivElement, RequestLogProps>(function RequestLog(
  {
    entries,
    selectedId: selectedIdProp,
    onSelect,
    statusFilter: statusFilterProp,
    onStatusFilterChange,
    emptyLabel = 'No requests',
    labels,
  renderDetail,
    className,
    ...props
  },
  ref,
) {
  const [statusFilter, setStatusFilter] = useControllableState<RequestLogFilter>({
    value: statusFilterProp,
    defaultValue: 'all',
    onChange: onStatusFilterChange,
  })
  const [selectedId, setSelectedId] = useControllableState<string>({
    value: selectedIdProp,
    defaultValue: '',
    onChange: (next) => onSelect?.(next),
  })
  const text = labelCopy(labels, DEFAULT_LABELS)

  const filtered = useMemo(
    () => (statusFilter === 'all' ? entries : entries.filter((entry) => entry.status === statusFilter)),
    [entries, statusFilter],
  )
  // A log can be long: draw a bounded number of rows and a bounded detail pane.
  const visible = filtered.slice(0, MAX_VISIBLE_ROWS)
  const statusColumn = text('columnStatus')
  const headers: { key: keyof RequestLogLabels; label: string }[] = [
    { key: 'columnTime', label: text('columnTime') },
    { key: 'columnMethod', label: text('columnMethod') },
    { key: 'columnPath', label: text('columnPath') },
    { key: 'columnStatus', label: statusColumn },
    { key: 'columnLatency', label: text('columnLatency') },
    { key: 'columnTokens', label: text('columnTokens') },
  ]

  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, id: string) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setSelectedId(id)
    }
  }

  return (
    <div ref={ref} className={cn('flex flex-col gap-3 w-full', className)} {...props}>
      <div className="motet-toolbar-row flex justify-between gap-3">
        <div
          role="group"
          aria-label={text('filterLabel')}
          className="flex flex-wrap items-center gap-1"
        >
          {FILTERS.map(({ value, key }) => {
            const active = value === statusFilter
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(value)}
                className={cn(
                  'inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                  focusRing,
                  active
                    ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border-transparent'
                    : 'bg-[var(--mt-bg-surface)] text-[var(--mt-text-secondary)] border-[var(--mt-border-default)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)]',
                )}
              >
                {text(key)}
              </button>
            )
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-4 py-6 text-center text-[13px] text-[var(--mt-text-secondary)]">
          {emptyLabel}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]">
          <div className="overflow-x-auto">
            <table role="grid" className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)]">
                  {headers.map(({ key: column, label }) => (
                    <th
                      key={column}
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
                {visible.map((entry) => {
                  const selected = entry.id === selectedId
                  const detailText = entry.detail?.slice(0, MAX_DETAIL_LENGTH)
                  const detailClipped = (entry.detail?.length ?? 0) > MAX_DETAIL_LENGTH
                  const clippedDetail = detailClipped ? `${detailText}${DETAIL_CLIPPED_MARKER}` : (detailText ?? '')
                  const { Icon, bg, icon, key } = STATUS[entry.status]
                  const statusText = text(key)
                  return (
                    <Fragment key={entry.id}>
                      <tr
                        tabIndex={0}
                        aria-selected={selected}
                        onClick={() => setSelectedId(entry.id)}
                        onKeyDown={(event) => handleRowKeyDown(event, entry.id)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          focusRing,
                          selected
                            ? 'bg-[var(--mt-bg-subtle)]'
                            : 'hover:bg-[var(--mt-bg-elevated)]',
                        )}
                      >
                        <td
                          className={cn(
                            'font-mono text-[11px] tabular-nums whitespace-nowrap text-[var(--mt-text-secondary)]',
                            cellPad,
                          )}
                        >
                          {entry.timestamp}
                        </td>
                        <td className={cn('text-[13px] text-[var(--mt-text-primary)]', cellPad)}>
                          {entry.method}
                        </td>
                        <td
                          className={cn(
                            'font-mono text-[11px] whitespace-nowrap text-[var(--mt-text-secondary)]',
                            cellPad,
                          )}
                        >
                          {entry.path ?? '—'}
                        </td>
                        <td className={cellPad}>
                          <span
                            role="img"
                            aria-label={`${statusColumn}: ${statusText}`}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium',
                              bg,
                            )}
                          >
                            <Icon className={cn('h-3 w-3', icon)} aria-hidden="true" />
                            <span className="text-[var(--mt-text-primary)]">{statusText}</span>
                          </span>
                        </td>
                        <td
                          className={cn(
                            'font-mono text-[11px] tabular-nums whitespace-nowrap text-[var(--mt-text-secondary)]',
                            cellPad,
                          )}
                        >
                          {entry.latencyMs} ms
                        </td>
                        <td
                          className={cn(
                            'font-mono text-[11px] tabular-nums text-[var(--mt-text-secondary)]',
                            cellPad,
                          )}
                        >
                          {entry.tokens ?? '—'}
                        </td>
                      </tr>
                      {selected && entry.detail && (
                        <tr>
                          <td colSpan={6} className="bg-[var(--mt-bg-elevated)] px-4 py-3">
                            <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-[var(--mt-text-tertiary)]">
                              {text('detailLabel')}
                            </div>
                            {renderDetail?.(entry, clippedDetail) ?? (
                              <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-[var(--mt-text-primary)]">
                                {clippedDetail}
                              </pre>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          {filtered.length > visible.length && (
            <div className="border-t border-[var(--mt-border-subtle)] px-4 py-2.5 text-[11px] text-[var(--mt-text-tertiary)]">
              {visible.length} / {filtered.length} {text('truncated')}
            </div>
          )}
        </div>
      )}
    </div>
  )
})
