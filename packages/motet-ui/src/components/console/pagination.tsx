'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { DEFAULT_MOTET_LABELS, useMotetLabels } from '../../lib/motet-labels'

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  totalItems?: number
  pageSize?: number
}

const edgeButton =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] text-[var(--mt-text-secondary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'

/** `aria-label` needs a string; non-text provider labels keep English. */
function labelText(label: ReactNode, fallback: string): string {
  return typeof label === 'string' || typeof label === 'number' ? String(label) : fallback
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  { page, pageCount, onPageChange, totalItems, pageSize, className, ...props },
  ref,
) {
  const providerLabels = useMotetLabels()
  const showRange = typeof totalItems === 'number' && typeof pageSize === 'number'
  const start = showRange ? (totalItems === 0 ? 0 : (page - 1) * pageSize + 1) : 0
  const end = showRange ? Math.min(page * pageSize, totalItems) : 0
  const pages = Array.from({ length: Math.max(pageCount, 0) }, (_, i) => i + 1)

  return (
    <nav
      ref={ref}
      aria-label="Pagination"
      className={cn(
        'motet-stack-row flex items-center justify-between gap-3 text-xs text-[var(--mt-text-secondary)]',
        className,
      )}
      {...props}
    >
      {showRange ? (
        <span className="font-mono text-[11.5px] text-[var(--mt-text-tertiary)]">
          <strong className="font-semibold text-[var(--mt-text-primary)]">{start}</strong>–
          <strong className="font-semibold text-[var(--mt-text-primary)]">{end}</strong> of{' '}
          <strong className="font-semibold text-[var(--mt-text-primary)]">{totalItems}</strong>
        </span>
      ) : (
        <span />
      )}

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={edgeButton}
          aria-label={labelText(providerLabels.previousPage, DEFAULT_MOTET_LABELS.previousPage)}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {pages.map((p) => {
          const active = p === page
          return (
            <button
              key={p}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onPageChange(p)}
              className={cn(
                'inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 font-mono text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
                active
                  ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)]'
                  : 'border border-transparent text-[var(--mt-text-secondary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)]',
              )}
            >
              {p}
            </button>
          )
        })}

        <button
          type="button"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          className={edgeButton}
          aria-label={labelText(providerLabels.nextPage, DEFAULT_MOTET_LABELS.nextPage)}
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
})
