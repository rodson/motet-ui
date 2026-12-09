'use client'

import { CornerDownLeft, Search, X } from 'lucide-react'
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { useFocusTrap } from '../../lib/focus-trap'
import { MotetPortal } from '../../lib/portal'
import { scrollOptionIntoView } from '../../lib/scroll-into-view'
import { useEscape } from '../../lib/use-escape'
import { usePaintLayer } from '../../lib/use-paint-layer'
import { Kbd } from '../foundation/kbd'

export interface CommandItem {
  id: string
  group: string
  label: string
  hint?: string
  icon?: ReactNode
  onSelect: () => void
}

export interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: CommandItem[]
  placeholder?: string
  emptyText?: string
}

/**
 * Modal command palette. Mounts its dialog only while `open`, so the query and
 * active row reset on every open.
 */
export function CommandPalette({ open, onOpenChange, items, placeholder, emptyText }: CommandPaletteProps) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  return (
    <>
      {/* Zero-size anchor so the portal can inherit the surrounding Motet theme. */}
      <span ref={anchorRef} aria-hidden="true" style={{ display: 'none' }} />
      {open && (
        <MotetPortal themeFrom={anchorRef}>
          <PaletteDialog
            onOpenChange={onOpenChange}
            items={items}
            placeholder={placeholder}
            emptyText={emptyText}
          />
        </MotetPortal>
      )}
    </>
  )
}

function PaletteDialog({
  onOpenChange,
  items,
  placeholder = 'Search commands…',
  emptyText = 'No results found',
}: Omit<CommandPaletteProps, 'open'>) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)
  const uid = useId()
  const listId = `${uid}-list`
  const optionId = (index: number) => `${uid}-option-${index}`

  const close = () => onOpenChange(false)
  useFocusTrap(true, panelRef)
  useEscape(true, close)
  const zIndex = usePaintLayer(true)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false),
    )
  }, [items, query])

  // Groups in order of first appearance; `flat` is the same options in display
  // order, so keyboard navigation walks what the user sees.
  const { groups, flat } = useMemo(() => {
    const map = new Map<string, CommandItem[]>()
    results.forEach((item) => {
      const entries = map.get(item.group) ?? []
      entries.push(item)
      map.set(item.group, entries)
    })
    const ordered: CommandItem[] = []
    const built = Array.from(map, ([name, list]) => ({
      name,
      entries: list.map((item) => {
        ordered.push(item)
        return { item, index: ordered.length - 1 }
      }),
    }))
    return { groups: built, flat: ordered }
  }, [results])

  const hasResults = results.length > 0
  const active = hasResults ? Math.min(activeIndex, results.length - 1) : 0

  useEffect(() => {
    if (hasResults) scrollOptionIntoView(optionId(active))
    // optionId is derived from a stable id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, hasResults])

  const run = (item: CommandItem) => {
    item.onSelect()
    close()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    const last = results.length - 1
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (hasResults) setActiveIndex(active >= last ? 0 : active + 1)
        break
      case 'ArrowUp':
        event.preventDefault()
        if (hasResults) setActiveIndex(active <= 0 ? last : active - 1)
        break
      case 'Home':
        if (hasResults && !event.shiftKey) {
          event.preventDefault()
          setActiveIndex(0)
        }
        break
      case 'End':
        if (hasResults && !event.shiftKey) {
          event.preventDefault()
          setActiveIndex(last)
        }
        break
      case 'Enter': {
        const item = flat[active]
        if (item) {
          event.preventDefault()
          run(item)
        }
        break
      }
    }
  }

  return (
    <div
      style={{ zIndex }}
      className="fixed inset-0 flex items-start justify-center bg-black/60 backdrop-blur-xs pt-[12vh] px-4 motet-animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]"
        style={{ boxShadow: 'var(--mt-shadow-popover)' }}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--mt-border-subtle)] px-4 h-12">
          <Search className="h-4 w-4 text-[var(--mt-text-tertiary)] shrink-0" aria-hidden="true" />
          <input
            role="combobox"
            aria-expanded={hasResults}
            aria-controls={hasResults ? listId : undefined}
            aria-activedescendant={hasResults ? optionId(active) : undefined}
            aria-autocomplete="list"
            aria-label={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm text-[var(--mt-text-primary)] placeholder:text-[var(--mt-text-tertiary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={close}
            className="rounded-lg p-1 text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
            aria-label="Close command palette"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2">
          {hasResults ? (
            <div id={listId} role="listbox" aria-label="Commands">
              {groups.map((group, groupIndex) => {
                const labelId = `${uid}-group-${groupIndex}`
                return (
                  <div key={group.name} role="group" aria-labelledby={labelId} className="mb-2 last:mb-0">
                    <div
                      id={labelId}
                      aria-hidden="true"
                      className="px-2.5 py-1.5 text-[10.5px] font-medium uppercase tracking-wider text-[var(--mt-text-tertiary)]"
                    >
                      {group.name}
                    </div>
                    {group.entries.map(({ item, index }) => {
                      const isActive = index === active
                      return (
                        <div
                          key={item.id}
                          id={optionId(index)}
                          role="option"
                          aria-selected={isActive}
                          onMouseMove={() => index !== active && setActiveIndex(index)}
                          onClick={() => run(item)}
                          className={cn(
                            'flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition-colors cursor-pointer',
                            isActive
                              ? 'bg-[var(--mt-bg-hover)] text-[var(--mt-text-primary)]'
                              : 'text-[var(--mt-text-secondary)]',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {item.icon && (
                              <span className="text-[var(--mt-text-tertiary)] shrink-0" aria-hidden="true">
                                {item.icon}
                              </span>
                            )}
                            <span className="truncate font-medium">{item.label}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {item.hint && (
                              <span className="font-mono text-[11px] text-[var(--mt-text-tertiary)]">
                                {item.hint}
                              </span>
                            )}
                            {isActive && (
                              <CornerDownLeft
                                className="h-3.5 w-3.5 text-[var(--mt-text-tertiary)]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          ) : (
            <div role="status" className="py-10 text-center text-xs text-[var(--mt-text-tertiary)]">
              {emptyText}
            </div>
          )}
        </div>

        <div
          aria-hidden="true"
          className="flex items-center justify-between border-t border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)] px-4 py-2 text-[11px] text-[var(--mt-text-tertiary)]"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>↵</Kbd> Select
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <Kbd>ESC</Kbd> Close
          </span>
        </div>
      </div>
    </div>
  )
}
