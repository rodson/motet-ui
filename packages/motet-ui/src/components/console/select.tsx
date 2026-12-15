'use client'

import { Check, ChevronDown } from 'lucide-react'
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react'
import { cn } from '../../lib/utils'
import { MotetPortal } from '../../lib/portal'
import { usePosition } from '../../lib/position'
import { scrollOptionIntoView } from '../../lib/scroll-into-view'
import { useControllableState } from '../../lib/use-controllable-state'
import { useEscape } from '../../lib/use-escape'
import { usePaintLayer } from '../../lib/use-paint-layer'
import { useOutsideClick } from '../../lib/use-outside-click'

export interface SelectOption {
  value: string
  label: string
  meta?: string
  /** Shown but not selectable, and skipped by keyboard navigation. */
  disabled?: boolean
}

/** Indices the reader can actually choose, in list order. */
function enabledIndices(options: SelectOption[]): number[] {
  return options.flatMap((option, index) => (option.disabled ? [] : [index]))
}

/** Next enabled index after (or before) `current`, wrapping around. -1 if none. */
function stepEnabled(options: SelectOption[], current: number, direction: 1 | -1): number {
  const enabled = enabledIndices(options)
  if (enabled.length === 0) return -1
  const position = enabled.indexOf(current)
  if (position === -1) return direction === 1 ? enabled[0] : enabled[enabled.length - 1]
  return enabled[(position + direction + enabled.length) % enabled.length]
}

export interface SelectProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  label?: string
  options: SelectOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

/** `className` and rest props go to the root wrapper; the trigger is a button. */
export const Select = forwardRef<HTMLDivElement, SelectProps>(function Select(
  {
    label,
    options,
    value: valueProp,
    defaultValue,
    onChange,
    placeholder = 'Select an option…',
    disabled = false,
    className,
    ...props
  },
  ref,
) {
  const [value, setValue] = useControllableState<string>({
    value: valueProp,
    defaultValue: defaultValue ?? '',
    onChange,
  })
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const uid = useId()
  const listId = `${uid}-list`
  const labelId = `${uid}-label`
  const triggerId = `${uid}-trigger`
  const optionId = (index: number) => `${uid}-option-${index}`

  const focusListbox = useCallback((node: HTMLDivElement | null) => {
    node?.focus({ preventScroll: true })
  }, [])

  const { floatingStyles } = usePosition(triggerRef, menuRef, {
    placement: 'bottom-start',
    offset: 6,
  })

  const selectedIndex = options.findIndex((o) => o.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined
  const enabled = enabledIndices(options)

  const openMenu = () => {
    if (disabled) return
    setActiveIndex(selectedIndex >= 0 && !selected?.disabled ? selectedIndex : (enabled[0] ?? -1))
    setOpen(true)
  }
  const closeMenu = (restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }
  const choose = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    setValue(option.value)
    closeMenu()
  }

  useEscape(open, () => closeMenu())
  const zIndex = usePaintLayer(open)
  useOutsideClick([triggerRef, menuRef], () => closeMenu(false), open)

  useEffect(() => {
    if (open && activeIndex >= 0) scrollOptionIntoView(optionId(activeIndex))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex])

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.defaultPrevented || open) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu()
    }
  }

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((i) => stepEnabled(options, i, 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((i) => stepEnabled(options, i, -1))
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(enabled[0] ?? -1)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(enabled[enabled.length - 1] ?? -1)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(activeIndex)
        break
      case 'Tab':
        closeMenu()
        break
    }
  }

  return (
    <div ref={ref} className={cn('relative flex flex-col gap-1.5', className)} {...props}>
      {label && (
        <label
          id={labelId}
          htmlFor={triggerId}
          className="text-xs font-medium text-[var(--mt-text-secondary)]"
        >
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border bg-[var(--mt-bg-surface)] px-3 text-sm transition-all cursor-pointer text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] disabled:opacity-45 disabled:pointer-events-none',
          open
            ? 'border-[var(--mt-text-primary)]'
            : 'border-[var(--mt-border-default)] hover:border-[var(--mt-border-strong)]',
        )}
      >
        <span className={cn('truncate', !selected && 'text-[var(--mt-text-tertiary)]')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-[var(--mt-text-tertiary)] transition-transform duration-150 shrink-0',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <MotetPortal themeFrom={triggerRef}>
          <div
            ref={menuRef}
            style={{
              ...floatingStyles,
              zIndex,
              width: triggerRef.current?.offsetWidth || undefined,
              boxShadow: 'var(--mt-shadow-popover)',
            }}
            className="rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] p-1 motet-animate-fade-in"
          >
            <div
              ref={focusListbox}
              id={listId}
              role="listbox"
              tabIndex={-1}
              aria-label={label ?? placeholder}
              aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
              onKeyDown={handleListKeyDown}
              className="flex flex-col focus-visible:outline-none"
            >
              {options.map((opt, index) => {
                const isSelected = opt.value === value
                const isDisabled = opt.disabled === true
                return (
                  <div
                    key={opt.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={isDisabled || undefined}
                    onClick={() => choose(index)}
                    onMouseMove={() => !isDisabled && index !== activeIndex && setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                      isDisabled
                        ? 'cursor-not-allowed text-[var(--mt-text-tertiary)]'
                        : 'cursor-pointer',
                      isSelected
                        ? 'bg-[var(--mt-bg-hover)] text-[var(--mt-text-primary)] font-medium'
                        : !isDisabled && 'text-[var(--mt-text-secondary)]',
                      !isSelected && !isDisabled && index === activeIndex && 'bg-[var(--mt-bg-elevated)] text-[var(--mt-text-primary)]',
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      {opt.meta && (
                        <span className="font-mono text-[10.5px] text-[var(--mt-text-tertiary)]">
                          {opt.meta}
                        </span>
                      )}
                      {isSelected && (
                        <Check
                          className="h-3.5 w-3.5 text-[var(--mt-text-primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </span>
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
