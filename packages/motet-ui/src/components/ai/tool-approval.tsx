'use client'

import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/utils'

/** Optional overrides for the short labels. Omitted keys keep English. */
export interface ToolApprovalLabels {
  approve?: ReactNode
  deny?: ReactNode
  approved?: ReactNode
  denied?: ReactNode
  arguments?: ReactNode
}

export interface ToolApprovalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Tool name, rendered as the heading text. */
  title: string
  description?: ReactNode
  /** Host data shown as bounded plain text; never parsed, executed or loaded. */
  args?: unknown
  /** Default `pending`. Only `pending` offers the two decisions. */
  status?: 'pending' | 'approved' | 'denied'
  onApprove?: () => void
  onDeny?: () => void
  labels?: ToolApprovalLabels
}

const defaultLabels = {
  approve: 'Approve',
  deny: 'Deny',
  approved: 'Approved',
  denied: 'Denied',
  arguments: 'Arguments',
}

type LabelKey = keyof typeof defaultLabels

const MAX_ARGS_CHARS = 2000
const MAX_VALUE_CHARS = 240
const MAX_DEPTH = 4
const MAX_ENTRIES = 20

function clip(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit)}…` : text
}

/** `aria-label` and `title` need a string; non-text overrides keep English. */
function labelText(label: ReactNode, fallback: string): string {
  return typeof label === 'string' || typeof label === 'number' ? String(label) : fallback
}

/** A quoted, bounded plain-text value. */
function quoted(text: string): string {
  return JSON.stringify(clip(text, MAX_VALUE_CHARS))
}

/**
 * Bounded, JSON-like plain text for unknown host values. Depth, entry count,
 * value length and total length are capped; cycles, throwing getters, proxies,
 * BigInts and other non-serializable values never crash the render. Nothing is
 * parsed back, highlighted or turned into a URL-bearing element.
 */
function describeValue(value: unknown, depth: number, seen: Set<object>): string {
  if (value === null) return 'null'
  switch (typeof value) {
    case 'string':
      return quoted(value)
    case 'number':
    case 'boolean':
      return String(value)
    case 'bigint':
      return `${clip(value.toString(), MAX_VALUE_CHARS)}n`
    case 'undefined':
      return 'undefined'
    case 'symbol':
      return clip(String(value), MAX_VALUE_CHARS)
    case 'function':
      return '[Function]'
  }
  const obj = value as object
  if (seen.has(obj)) return '[Circular]'
  if (depth >= MAX_DEPTH) return '[Nested]'
  seen.add(obj)
  try {
    if (Array.isArray(obj)) {
      const items = obj.slice(0, MAX_ENTRIES).map((item) => describeValue(item, depth + 1, seen))
      return `[${items.join(', ')}${obj.length > MAX_ENTRIES ? ', …' : ''}]`
    }
    if (obj instanceof Map) return `Map(${obj.size})`
    if (obj instanceof Set) return `Set(${obj.size})`
    if (obj instanceof Date) {
      try {
        return quoted(obj.toISOString())
      } catch {
        return '[Invalid Date]'
      }
    }
    const keys = Object.keys(obj)
    const entries = keys.slice(0, MAX_ENTRIES).map((key) => {
      let child: unknown
      try {
        child = (obj as Record<string, unknown>)[key]
      } catch {
        return `${quoted(key)}: [Unavailable]`
      }
      return `${quoted(key)}: ${describeValue(child, depth + 1, seen)}`
    })
    return `{${entries.join(', ')}${keys.length > MAX_ENTRIES ? ', …' : ''}}`
  } catch {
    return '[Unavailable]'
  } finally {
    // Path-based: a repeated sibling is shown twice, only a cycle is elided.
    seen.delete(obj)
  }
}

function formatArgs(value: unknown): string {
  try {
    return clip(describeValue(value, 0, new Set()), MAX_ARGS_CHARS)
  } catch {
    return '[Unavailable]'
  }
}

function ApprovalButton({
  text,
  ariaLabel,
  onClick,
  tone,
}: {
  text: ReactNode
  ariaLabel: string
  onClick?: () => void
  tone: 'approve' | 'deny'
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center rounded-lg border px-2.5 py-1 text-[12px] transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
        'disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent',
        tone === 'approve'
          ? 'border-[var(--mt-status-success)] text-[var(--mt-status-success)] hover:bg-[var(--mt-status-success-bg)]'
          : 'border-[var(--mt-status-danger)] text-[var(--mt-status-danger)] hover:bg-[var(--mt-status-danger-bg)]',
      )}
    >
      {text}
    </button>
  )
}

/**
 * A host-owned decision for a waiting tool step. The component only renders
 * `title`, `description`, `args` and `status`, and reports clicks through the
 * two callbacks; it never decides, infers tool semantics or sends a request.
 */
export function ToolApproval({
  title,
  description,
  args,
  status = 'pending',
  onApprove,
  onDeny,
  labels,
  className,
  ...props
}: ToolApprovalProps) {
  const label = (key: LabelKey): ReactNode => labels?.[key] ?? defaultLabels[key]
  const ariaLabel = (key: LabelKey): string => labelText(labels?.[key], defaultLabels[key])

  return (
    <div
      {...props}
      data-slot="tool-approval"
      data-status={status}
      className={cn(
        'w-full rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-3 py-2',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--mt-text-primary)]">
          {title}
        </span>
        {status === 'approved' && (
          <span className="shrink-0 text-[11px] font-medium text-[var(--mt-status-success)]">
            {label('approved')}
          </span>
        )}
        {status === 'denied' && (
          <span className="shrink-0 text-[11px] font-medium text-[var(--mt-status-danger)]">
            {label('denied')}
          </span>
        )}
      </div>
      {description && (
        <div className="mt-1 text-[12px] leading-relaxed text-[var(--mt-text-secondary)]">
          {description}
        </div>
      )}
      {args !== undefined && (
        <div className="mt-2 border-t border-[var(--mt-border-subtle)] pt-2">
          <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--mt-text-tertiary)]">
            {label('arguments')}
          </p>
          <pre
            data-slot="tool-approval-args"
            className="m-0 max-h-[min(50vh,320px)] overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-[var(--mt-text-secondary)]"
          >
            {formatArgs(args)}
          </pre>
        </div>
      )}
      {status === 'pending' && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ApprovalButton
            text={label('approve')}
            ariaLabel={ariaLabel('approve')}
            onClick={onApprove}
            tone="approve"
          />
          <ApprovalButton
            text={label('deny')}
            ariaLabel={ariaLabel('deny')}
            onClick={onDeny}
            tone="deny"
          />
        </div>
      )}
    </div>
  )
}
