'use client'

import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { DEFAULT_MOTET_LABELS, useMotetLabels } from '../../lib/motet-labels'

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

type LabelKey = keyof ToolApprovalLabels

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

/** Shared, mutable character budget for one `args` description. */
interface ArgsBudget {
  remaining: number
  pieces: string[]
  clipped: boolean
}

/** Emit plain text only while the budget lasts, so no large string is built. */
function write(text: string, budget: ArgsBudget): void {
  if (text === '') return
  if (budget.remaining <= 0) {
    budget.clipped = true
    return
  }
  if (text.length > budget.remaining) {
    budget.pieces.push(text.slice(0, budget.remaining))
    budget.remaining = 0
    budget.clipped = true
    return
  }
  budget.pieces.push(text)
  budget.remaining -= text.length
}

/** A quoted, bounded plain-text value. */
function quoted(text: string, budget: ArgsBudget): void {
  write(JSON.stringify(clip(text, MAX_VALUE_CHARS)), budget)
}

/**
 * Bounded replacement for `Object.keys`: a hostile Proxy's `ownKeys` trap is
 * read once, then at most MAX_ENTRIES + 1 keys are inspected for enumerability.
 * Returns `null` when even the key list cannot be read.
 */
function enumerableKeys(obj: object): { keys: string[]; more: boolean } | null {
  let own: (string | symbol)[]
  try {
    own = Reflect.ownKeys(obj)
  } catch {
    return null
  }
  const limit = MAX_ENTRIES + 1
  const scanned = Math.min(own.length, limit)
  const keys: string[] = []
  for (let i = 0; i < scanned; i++) {
    const key = own[i]
    if (typeof key !== 'string') continue
    try {
      if (Object.prototype.propertyIsEnumerable.call(obj, key)) keys.push(key)
    } catch {
      // A throwing descriptor trap hides just this key.
    }
  }
  return {
    keys: keys.slice(0, MAX_ENTRIES),
    more: own.length > limit || keys.length > MAX_ENTRIES,
  }
}

/**
 * Bounded, JSON-like plain text for unknown host values. Depth, entry count,
 * value length and the shared character budget are capped; once the budget is
 * exhausted no further entries or getters are read. Cycles, throwing getters,
 * proxies, BigInts and other non-serializable values never crash the render.
 * Nothing is parsed back, highlighted or turned into a URL-bearing element.
 */
function describeValue(value: unknown, depth: number, seen: Set<object>, budget: ArgsBudget): void {
  if (budget.remaining <= 0) return
  if (value === null) return write('null', budget)
  switch (typeof value) {
    case 'string':
      return quoted(value, budget)
    case 'number':
    case 'boolean':
      return write(String(value), budget)
    case 'bigint':
      return write(`${clip(value.toString(), MAX_VALUE_CHARS)}n`, budget)
    case 'undefined':
      return write('undefined', budget)
    case 'symbol':
      return write(clip(String(value), MAX_VALUE_CHARS), budget)
    case 'function':
      return write('[Function]', budget)
  }
  const obj = value as object
  if (seen.has(obj)) return write('[Circular]', budget)
  if (depth >= MAX_DEPTH) return write('[Nested]', budget)
  seen.add(obj)
  try {
    if (Array.isArray(obj)) {
      write('[', budget)
      const count = Math.min(obj.length, MAX_ENTRIES)
      for (let i = 0; i < count && budget.remaining > 0; i++) {
        if (i > 0) write(', ', budget)
        if (budget.remaining <= 0) break
        let item: unknown
        try {
          item = obj[i]
        } catch {
          write('[Unavailable]', budget)
          continue
        }
        describeValue(item, depth + 1, seen, budget)
      }
      if (obj.length > MAX_ENTRIES) write(', …', budget)
      write(']', budget)
      return
    }
    if (obj instanceof Map) return write(`Map(${obj.size})`, budget)
    if (obj instanceof Set) return write(`Set(${obj.size})`, budget)
    if (obj instanceof Date) {
      try {
        return quoted(obj.toISOString(), budget)
      } catch {
        return write('[Invalid Date]', budget)
      }
    }
    const described = enumerableKeys(obj)
    if (described === null) return write('[Unavailable]', budget)
    const { keys, more } = described
    write('{', budget)
    for (let i = 0; i < keys.length && budget.remaining > 0; i++) {
      const key = keys[i]
      if (i > 0) write(', ', budget)
      quoted(key, budget)
      write(': ', budget)
      // The separator/key/colon writes may have used the last of the budget.
      if (budget.remaining <= 0) break
      let child: unknown
      try {
        child = (obj as Record<string, unknown>)[key]
      } catch {
        write('[Unavailable]', budget)
        continue
      }
      describeValue(child, depth + 1, seen, budget)
    }
    if (more) write(', …', budget)
    write('}', budget)
  } catch {
    write('[Unavailable]', budget)
  } finally {
    // Path-based: a repeated sibling is shown twice, only a cycle is elided.
    seen.delete(obj)
  }
}

function formatArgs(value: unknown): string {
  const budget: ArgsBudget = { remaining: MAX_ARGS_CHARS, pieces: [], clipped: false }
  try {
    describeValue(value, 0, new Set(), budget)
    // `pieces` is already capped at MAX_ARGS_CHARS, so joining is bounded too.
    const text = budget.pieces.join('')
    return budget.clipped ? `${text}…` : text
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
  const providerLabels = useMotetLabels()
  // The provider is only the default: the per-component `labels` prop still wins.
  const label = (key: LabelKey): ReactNode =>
    labels?.[key] ?? providerLabels[key] ?? DEFAULT_MOTET_LABELS[key]
  const ariaLabel = (key: LabelKey): string =>
    labelText(labels?.[key] ?? providerLabels[key], DEFAULT_MOTET_LABELS[key])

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
      {description != null && description !== false && description !== '' && (
        <div className="mt-1 text-[12px] leading-relaxed text-[var(--mt-text-secondary)]">
          {description}
        </div>
      )}
      {args !== undefined && (
        <div className="mt-2 border-t border-[var(--mt-border-subtle)] pt-2">
          <div className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--mt-text-tertiary)]">
            {label('arguments')}
          </div>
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
