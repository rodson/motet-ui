'use client'

import { ArrowDown, ArrowUp, ArrowUpDown, Check, Database, Minus, Search, X } from 'lucide-react'
import {
  forwardRef,
  useMemo,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { DEFAULT_MOTET_LABELS, labelText, useMotetLabels } from '../../lib/motet-labels'
import { useControllableState } from '../../lib/use-controllable-state'
import { Button } from '../foundation/button'
import { EmptyState } from './empty-state'
import { Pagination } from './pagination'

export interface DataTableColumn<T> {
  key: string
  header: ReactNode
  align?: 'left' | 'right'
  sortable?: boolean
  sortValue?: (row: T) => string | number
  render: (row: T) => ReactNode
  width?: string
}

export interface DataTableFilterPill {
  value: string
  label: string
  count?: number
}

export interface DataTableProps<T extends { id: string }>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  rows: T[]
  columns: DataTableColumn<T>[]
  searchPlaceholder?: string
  /** The search box is rendered only when this is provided. */
  searchFilter?: (row: T, query: string) => boolean
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  sortKey?: string | null
  defaultSortKey?: string | null
  onSortChange?: (sortKey: string | null, direction: 'asc' | 'desc') => void
  /** Filter pills are UI only: filter `rows` yourself in `onFilterChange`. */
  filters?: DataTableFilterPill[]
  activeFilter?: string
  defaultActiveFilter?: string
  onFilterChange?: (value: string) => void
  selectable?: boolean
  selectedIds?: string[]
  defaultSelectedIds?: string[]
  onSelectionChange?: (ids: string[]) => void
  bulkActions?: (selectedIds: string[], clearSelection: () => void) => ReactNode
  toolbarRight?: ReactNode
  density?: 'comfortable' | 'compact'
  /** 'scroll' (default) keeps nowrap cells and horizontal scrolling; 'wrap' fixes the table to its frame and wraps cells. */
  layout?: 'scroll' | 'wrap'
  pageSize?: number
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  onRowClick?: (row: T) => void
  emptyState?: ReactNode
}

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'

function DataTableInner<T extends { id: string }>(
  {
    rows,
    columns,
    searchPlaceholder = 'Search records…',
    searchFilter,
    query: queryProp,
    defaultQuery,
    onQueryChange,
    sortKey: sortKeyProp,
    defaultSortKey,
    onSortChange,
    filters,
    activeFilter: activeFilterProp,
    defaultActiveFilter = 'all',
    onFilterChange,
    selectable = false,
    selectedIds: selectedIdsProp,
    defaultSelectedIds,
    onSelectionChange,
    bulkActions,
    toolbarRight,
    density = 'comfortable',
    layout = 'scroll',
    pageSize = 10,
    page: pageProp,
    defaultPage = 1,
    onPageChange,
    onRowClick,
    emptyState,
    className,
    ...props
  }: DataTableProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  // Guard a host-supplied pageSize: 0 / NaN would make totalPages infinite.
  const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 10
  const [query, setQuery] = useControllableState<string>({
    value: queryProp,
    defaultValue: defaultQuery ?? '',
    onChange: onQueryChange,
  })
  const providerLabels = useMotetLabels()
  const [sortKey, setSortKey] = useControllableState<string | null>({
    value: sortKeyProp,
    defaultValue: defaultSortKey ?? null,
  })
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [selectedIds, setSelectedIds] = useControllableState<string[]>({
    value: selectedIdsProp,
    defaultValue: defaultSelectedIds ?? [],
    onChange: onSelectionChange,
  })
  const [page, setPage] = useControllableState<number>({
    value: pageProp,
    defaultValue: defaultPage,
    onChange: onPageChange,
  })
  const [activeFilter, setActiveFilter] = useControllableState<string>({
    value: activeFilterProp,
    defaultValue: defaultActiveFilter,
    onChange: onFilterChange,
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || !searchFilter) return rows
    return rows.filter((row) => searchFilter(row, q))
  }, [rows, query, searchFilter])

  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    const getter = columns.find((c) => c.key === sortKey)?.sortValue
    if (!getter) return filtered
    return [...filtered].sort((a, b) => {
      const va = getter(a)
      const vb = getter(b)
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va))
    })
  }, [filtered, sortKey, sortDir, columns])

  const totalPages = Math.max(1, Math.ceil(sorted.length / safePageSize))
  const safePage = Math.min(Math.max(page, 1), totalPages)
  const paginated = useMemo(
    () => sorted.slice((safePage - 1) * safePageSize, safePage * safePageSize),
    [sorted, safePage, safePageSize],
  )

  const visibleIds = paginated.map((r) => r.id)
  const selectedVisible = visibleIds.filter((id) => selectedIds.includes(id)).length
  const allVisibleSelected = visibleIds.length > 0 && selectedVisible === visibleIds.length
  const someVisibleSelected = selectedVisible > 0 && !allVisibleSelected

  const toggleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key)
      setSortDir('asc')
      onSortChange?.(key, 'asc')
    } else if (sortDir === 'asc') {
      setSortDir('desc')
      onSortChange?.(key, 'desc')
    } else {
      setSortKey(null)
      onSortChange?.(null, 'asc')
    }
  }

  const toggleAllVisible = () => {
    if (allVisibleSelected) setSelectedIds(selectedIds.filter((id) => !visibleIds.includes(id)))
    else setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])))
  }

  const toggleOne = (id: string) => {
    setSelectedIds(
      selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
    )
  }

  const clearSelection = () => setSelectedIds([])
  const cellPad = density === 'compact' ? 'py-2 px-3' : 'py-3 px-4'
  const wrap = layout === 'wrap'
  // `wrap-anywhere` (unlike `break-words`) also shrinks the min-content size of
  // unbroken tokens inside nested flex content, so `overflow-hidden` never clips them.
  const cellWrap = wrap ? 'whitespace-normal wrap-anywhere' : 'whitespace-nowrap'

  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: T) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) {
      event.preventDefault()
      onRowClick?.(row)
    }
  }

  return (
    <div ref={ref} className={cn('flex flex-col gap-3 w-full', className)} {...props}>
      <div className="motet-toolbar-row flex justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {searchFilter && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-3 h-9 motet-search-field focus-within:border-[var(--mt-text-primary)] transition-colors">
              <Search
                className="h-3.5 w-3.5 text-[var(--mt-text-tertiary)] shrink-0"
                aria-hidden="true"
              />
              <input
                value={query}
                aria-label={searchPlaceholder}
                onChange={(e) => {
                  setQuery(e.target.value)
                  if (page !== 1) setPage(1)
                }}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-xs text-[var(--mt-text-primary)] placeholder:text-[var(--mt-text-tertiary)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className={cn(
                    'text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-primary)] cursor-pointer',
                    focusRing,
                  )}
                  aria-label={labelText(providerLabels.clearSearch, DEFAULT_MOTET_LABELS.clearSearch)}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {filters && filters.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {filters.map((pill) => {
                const active = pill.value === activeFilter
                return (
                  <button
                    key={pill.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setActiveFilter(pill.value)
                      if (page !== 1) setPage(1)
                    }}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                      focusRing,
                      active
                        ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border-transparent'
                        : 'bg-[var(--mt-bg-surface)] text-[var(--mt-text-secondary)] border-[var(--mt-border-default)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)]',
                    )}
                  >
                    <span>{pill.label}</span>
                    {typeof pill.count === 'number' && (
                      <span
                        className={cn(
                          'font-mono text-[10px]',
                          active ? 'opacity-75' : 'text-[var(--mt-text-tertiary)]',
                        )}
                      >
                        {pill.count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {toolbarRight && <div className="flex items-center gap-2 shrink-0">{toolbarRight}</div>}
      </div>

      {selectable && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--mt-border-strong)] bg-[var(--mt-bg-elevated)] px-3.5 py-2 motet-animate-fade-in">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--mt-accent-solid)] px-1.5 font-mono text-[11px] font-semibold text-[var(--mt-accent-solid-fg)]">
              {selectedIds.length}
            </span>
            <span className="font-medium text-[var(--mt-text-primary)]">
              {selectedIds.length === 1
                ? (providerLabels.rowSelected ?? DEFAULT_MOTET_LABELS.rowSelected)
                : (providerLabels.rowsSelected ?? DEFAULT_MOTET_LABELS.rowsSelected)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {bulkActions?.(selectedIds, clearSelection)}
            <Button variant="ghost" size="xs" pill onClick={clearSelection}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {paginated.length === 0 ? (
        (emptyState ?? (
          <EmptyState
            icon={<Database className="h-5 w-5" />}
            title={labelText(
              providerLabels.noMatchingRecords,
              DEFAULT_MOTET_LABELS.noMatchingRecords,
            )}
            description="Try adjusting your search query or clearing active status filters."
            action={
              (query || (activeFilter && activeFilter !== 'all')) && (
                <Button
                  variant="outline"
                  size="sm"
                  pill
                  onClick={() => {
                    setQuery('')
                    setActiveFilter('all')
                  }}
                >
                  {providerLabels.resetFilters ?? DEFAULT_MOTET_LABELS.resetFilters}
                </Button>
              )
            }
          />
        ))
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]">
          <div className={wrap ? 'overflow-hidden' : 'overflow-x-auto'}>
            <table role="grid" className={cn('w-full border-collapse text-left', wrap && 'table-fixed')}>
              <thead>
                <tr className="border-b border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)]">
                  {selectable && (
                    <th scope="col" className={cn('w-10', cellPad)}>
                      <Checkbox
                        checked={allVisibleSelected}
                        indeterminate={someVisibleSelected}
                        onChange={toggleAllVisible}
                        ariaLabel={labelText(providerLabels.selectAllRowsOnPage, DEFAULT_MOTET_LABELS.selectAllRowsOnPage)}
                      />
                    </th>
                  )}
                  {columns.map((col) => {
                    const isSorted = sortKey === col.key
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        aria-sort={
                          col.sortable
                            ? isSorted
                              ? sortDir === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : 'none'
                            : undefined
                        }
                        style={col.width ? { width: col.width } : undefined}
                        className={cn(
                          'text-[11px] font-medium uppercase tracking-wider text-[var(--mt-text-tertiary)] select-none',
                          cellWrap,
                          col.align === 'right' && 'text-right',
                          cellPad,
                        )}
                      >
                        {col.sortable ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className={cn(
                              'inline-flex items-center gap-1 hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer',
                              focusRing,
                              col.align === 'right' && 'flex-row-reverse',
                              isSorted && 'text-[var(--mt-text-primary)]',
                            )}
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3 w-3" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-50" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--mt-border-subtle)]">
                {paginated.map((row) => {
                  const selected = selectedIds.includes(row.id)
                  return (
                    <tr
                      key={row.id}
                      tabIndex={onRowClick ? 0 : undefined}
                      aria-selected={selectable ? selected : undefined}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      onKeyDown={onRowClick ? (e) => handleRowKeyDown(e, row) : undefined}
                      className={cn(
                        'transition-colors',
                        onRowClick && ['cursor-pointer', focusRing],
                        selected ? 'bg-[var(--mt-bg-subtle)]' : 'hover:bg-[var(--mt-bg-elevated)]',
                      )}
                    >
                      {selectable && (
                        <td className={cellPad} onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selected}
                            onChange={() => toggleOne(row.id)}
                            ariaLabel={`${labelText(providerLabels.selectRow, DEFAULT_MOTET_LABELS.selectRow)} ${row.id}`}
                          />
                        </td>
                      )}
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={cn(
                            'text-[13px] text-[var(--mt-text-primary)]',
                            cellWrap,
                            col.align === 'right' && 'text-right',
                            cellPad,
                          )}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)]/60 px-4 py-2.5">
            <Pagination
              page={safePage}
              pageCount={totalPages}
              totalItems={sorted.length}
              pageSize={safePageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  ariaLabel,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: () => void
  ariaLabel: string
}) {
  const on = checked || indeterminate
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={cn(
        'flex h-4 w-4 items-center justify-center rounded-[5px] border transition-colors cursor-pointer',
        focusRing,
        on
          ? 'bg-[var(--mt-accent-solid)] border-transparent text-[var(--mt-accent-solid-fg)]'
          : 'bg-transparent border-[var(--mt-border-strong)] hover:border-[var(--mt-text-primary)]',
      )}
    >
      {indeterminate ? (
        <Minus className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
      ) : (
        checked && <Check className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
      )}
    </button>
  )
}

export const DataTable = forwardRef(DataTableInner) as <T extends { id: string }>(
  props: DataTableProps<T> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement | null
