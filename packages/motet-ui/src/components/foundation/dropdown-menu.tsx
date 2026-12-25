'use client'

import { ChevronDown } from 'lucide-react'
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { DEFAULT_MOTET_LABELS, useMotetLabels } from '../../lib/motet-labels'
import { MotetPortal } from '../../lib/portal'
import { usePosition } from '../../lib/position'
import { scrollOptionIntoView } from '../../lib/scroll-into-view'
import { useControllableState } from '../../lib/use-controllable-state'
import { useEscape } from '../../lib/use-escape'
import { useOutsideClick } from '../../lib/use-outside-click'
import { usePaintLayer } from '../../lib/use-paint-layer'
import { Kbd } from './kbd'

export interface DropdownMenuItem {
  id: string
  label: string
  /** Shortcut hint only; keyboard shortcuts belong to the host. */
  shortcut?: string
  icon?: ReactNode
  /** Shown but not selectable, and skipped by keyboard navigation. */
  disabled?: boolean
  tone?: 'default' | 'danger'
}

export interface DropdownMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  items: DropdownMenuItem[]
  label?: string
  trigger?: ReactNode
  /** Which edge of the trigger the menu lines up with. */
  align?: 'left' | 'right'
  /** Reports the chosen id; the host owns the action. */
  onSelect?: (id: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

/** `aria-label` needs a string; non-text provider labels keep English. */
function labelText(label: ReactNode, fallback: string): string {
  return typeof label === 'string' || typeof label === 'number' ? String(label) : fallback
}

/** Indices the reader can actually choose, in list order. */
function enabledIndices(items: DropdownMenuItem[]): number[] {
  return items.flatMap((item, index) => (item.disabled ? [] : [index]))
}

/** Next enabled index after (or before) `current`, wrapping around. -1 if none. */
function stepEnabled(items: DropdownMenuItem[], current: number, direction: 1 | -1): number {
  const enabled = enabledIndices(items)
  if (enabled.length === 0) return -1
  const position = enabled.indexOf(current)
  if (position === -1) return direction === 1 ? enabled[0] : enabled[enabled.length - 1]
  return enabled[(position + direction + enabled.length) % enabled.length]
}

/** `className` and rest props go to the root wrapper, except `aria-label`;
 * that names the trigger. The trigger is a button. */
export const DropdownMenu = forwardRef<HTMLDivElement, DropdownMenuProps>(function DropdownMenu(
  {
    items = [],
    label,
    trigger,
    align = 'left',
    onSelect,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    className,
    'aria-label': ariaLabel,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  })
  const providerLabels = useMotetLabels()
  const menuLabel: ReactNode = providerLabels.menu ?? DEFAULT_MOTET_LABELS.menu
  const [activeIndex, setActiveIndex] = useState(-1)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const uid = useId()
  const menuId = `${uid}-menu`
  const labelId = `${uid}-label`
  const triggerId = `${uid}-trigger`
  const itemId = useCallback((index: number) => `${uid}-item-${index}`, [uid])

  const enabled = enabledIndices(items)
  const firstEnabled = enabled[0] ?? -1
  const lastEnabled = enabled[enabled.length - 1] ?? -1
  // Derive instead of storing on render: a controlled `open` or a changed item
  // list must land on an enabled row in the same commit.
  const active = enabled.includes(activeIndex) ? activeIndex : firstEnabled

  const { floatingStyles } = usePosition(triggerRef, menuRef, {
    placement: align === 'right' ? 'bottom-end' : 'bottom-start',
    offset: 6,
  })

  // The menu takes focus as soon as it mounts, so `aria-activedescendant` is on
  // the focused node. Scroll on mount too: the open effect runs before the
  // portal's children exist.
  const focusMenu = useCallback(
    (node: HTMLDivElement | null) => {
      node?.focus({ preventScroll: true })
      if (node && active >= 0) scrollOptionIntoView(itemId(active))
    },
    [active, itemId],
  )

  const openMenu = (index = firstEnabled) => {
    setActiveIndex(index)
    setOpen(true)
  }
  const closeMenu = (restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }
  const choose = (index: number) => {
    const item = items[index]
    if (!item || item.disabled) return
    onSelect?.(item.id)
    closeMenu()
  }

  useEscape(open, () => closeMenu())
  const zIndex = usePaintLayer(open)
  useOutsideClick([triggerRef, menuRef], () => closeMenu(false), open)
  useEffect(() => {
    if (open && active >= 0) scrollOptionIntoView(itemId(active))
  }, [open, active, itemId])

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.defaultPrevented || open) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu()
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex(stepEnabled(items, active, 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex(stepEnabled(items, active, -1))
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(firstEnabled)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(lastEnabled)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(active)
        break
      case 'Tab':
        closeMenu()
        break
    }
  }

  return (
    <div ref={ref} className={cn('relative inline-flex flex-col gap-1.5', className)} {...props}>
      {label && (
        <span id={labelId} className="text-xs font-medium text-[var(--mt-text-secondary)]">
          {label}
        </span>
      )}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? labelId : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition-all cursor-pointer text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
          open
            ? 'bg-[var(--mt-bg-hover)] border-[var(--mt-border-strong)]'
            : 'bg-[var(--mt-bg-surface)] border-[var(--mt-border-default)] hover:border-[var(--mt-border-strong)]',
        )}
      >
        {trigger ?? <span className="truncate">{label ?? menuLabel}</span>}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[var(--mt-text-tertiary)] transition-transform duration-150',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <MotetPortal themeFrom={triggerRef}>
          <div
            ref={menuRef}
            style={{ ...floatingStyles, zIndex, boxShadow: 'var(--mt-shadow-popover)' }}
            className="w-[232px] rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] p-1 motet-animate-fade-in"
          >
            <div
              ref={focusMenu}
              id={menuId}
              role="menu"
              tabIndex={-1}
              aria-label={label ?? labelText(menuLabel, DEFAULT_MOTET_LABELS.menu)}
              aria-activedescendant={active >= 0 ? itemId(active) : undefined}
              onKeyDown={handleMenuKeyDown}
              className="flex flex-col gap-0.5 max-h-[min(70vh,420px)] overflow-y-auto focus-visible:outline-none"
            >
              {items.map((item, index) => {
                const isDisabled = item.disabled === true
                const isActive = !isDisabled && index === active
                return (
                  <div
                    key={item.id}
                    id={itemId(index)}
                    role="menuitem"
                    aria-disabled={isDisabled || undefined}
                    onClick={() => choose(index)}
                    onMouseMove={() => !isDisabled && index !== active && setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors text-[var(--mt-text-secondary)]',
                      isDisabled ? 'cursor-not-allowed' : 'cursor-pointer',
                      isActive && 'bg-[var(--mt-bg-elevated)] text-[var(--mt-text-primary)]',
                      isDisabled && 'text-[var(--mt-text-tertiary)] opacity-60',
                      !isDisabled && item.tone === 'danger' && 'text-[var(--mt-status-danger)]',
                    )}
                  >
                    {item.icon && (
                      <span
                        aria-hidden="true"
                        className="flex h-4 w-4 shrink-0 items-center justify-center text-[var(--mt-text-tertiary)]"
                      >
                        {item.icon}
                      </span>
                    )}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.shortcut && <Kbd>{item.shortcut}</Kbd>}
                  </div>
                )
              })}
            </div>
          </div>
        </MotetPortal>
      )}
    </div>
  )
})
