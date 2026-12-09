'use client'

import { Brain, Check, ChevronDown, Cpu, Sparkles, Zap } from 'lucide-react'
import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
} from 'react'
import { cn } from '../../lib/utils'
import { MotetPortal } from '../../lib/portal'
import { usePosition } from '../../lib/position'
import { useControllableState } from '../../lib/use-controllable-state'
import { useEscape } from '../../lib/use-escape'
import { usePaintLayer } from '../../lib/use-paint-layer'
import { useOutsideClick } from '../../lib/use-outside-click'
import { Badge } from '../foundation/badge'

export interface AIModelOption {
  id: string
  name: string
  description?: string
  family?: string
  tag?: string
  contextWindow?: string
  latency?: string
  icon?: 'reasoning' | 'fast' | 'flagship' | 'compute'
}

/** Neutral example data; replace with your own models. */
export const DEFAULT_MODELS: AIModelOption[] = [
  {
    id: 'deep-reasoning',
    name: 'Deep Reasoning',
    description: 'Multi-step planning for complex analysis, architecture and math',
    tag: 'Reasoning',
    contextWindow: '256K',
    latency: '1.8s TTFT',
    icon: 'reasoning',
  },
  {
    id: 'balanced',
    name: 'Balanced',
    description: 'A well-rounded model for writing, vision and long context',
    tag: 'Flagship',
    contextWindow: '128K',
    latency: '0.4s TTFT',
    icon: 'flagship',
  },
  {
    id: 'compute',
    name: 'Compute',
    description: 'Efficient reasoning tuned for code and structured outputs',
    tag: 'Code',
    contextWindow: '200K',
    latency: '0.9s TTFT',
    icon: 'compute',
  },
  {
    id: 'fast',
    name: 'Fast',
    description: 'Low-latency responses for search, editing and everyday tasks',
    tag: 'Fast',
    contextWindow: '128K',
    latency: '0.18s TTFT',
    icon: 'fast',
  },
]

function ModelIcon({ kind }: { kind: AIModelOption['icon'] }) {
  const cls = 'h-4 w-4'
  switch (kind) {
    case 'reasoning':
      return <Brain className={cls} aria-hidden="true" />
    case 'fast':
      return <Zap className={cls} aria-hidden="true" />
    case 'compute':
      return <Cpu className={cls} aria-hidden="true" />
    default:
      return <Sparkles className={cls} aria-hidden="true" />
  }
}

export interface ModelSelectorProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange'> {
  models?: AIModelOption[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  /** Which edge of the button the menu lines up with. */
  align?: 'left' | 'right'
  compact?: boolean
}

export const ModelSelector = forwardRef<HTMLButtonElement, ModelSelectorProps>(
  function ModelSelector(
    {
      models = DEFAULT_MODELS,
      value: valueProp,
      defaultValue,
      onChange,
      align = 'left',
      compact = false,
      className,
      onKeyDown,
      onClick,
      ...props
    },
    forwardedRef,
  ) {
    const [value, setValue] = useControllableState<string>({
      value: valueProp,
      defaultValue: defaultValue ?? models[0]?.id ?? '',
      onChange,
    })
    const [open, setOpen] = useState(false)
    const [activeIndex, setActiveIndex] = useState(0)
    const triggerRef = useRef<HTMLButtonElement | null>(null)
    const menuRef = useRef<HTMLDivElement>(null)
    const uid = useId()
    const listId = `${uid}-list`
    const labelId = `${uid}-label`
    const optionId = (index: number) => `${uid}-option-${index}`

    const setTriggerRef = useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node
        if (typeof forwardedRef === 'function') forwardedRef(node)
        else if (forwardedRef) forwardedRef.current = node
      },
      [forwardedRef],
    )

    // The listbox takes focus as soon as it mounts (the portal mounts it a
    // render after `open` flips), so `aria-activedescendant` is on the focused node.
    const focusListbox = useCallback((node: HTMLDivElement | null) => {
      node?.focus({ preventScroll: true })
    }, [])

    const { floatingStyles } = usePosition(triggerRef, menuRef, {
      placement: align === 'right' ? 'bottom-end' : 'bottom-start',
      offset: 8,
    })

    const selectedIndex = models.findIndex((m) => m.id === value)
    const selected = models[selectedIndex >= 0 ? selectedIndex : 0]

    const openMenu = (index = Math.max(selectedIndex, 0)) => {
      setActiveIndex(index)
      setOpen(true)
    }
    const closeMenu = (restoreFocus = true) => {
      setOpen(false)
      if (restoreFocus) triggerRef.current?.focus()
    }
    const choose = (index: number) => {
      const model = models[index]
      if (model) setValue(model.id)
      closeMenu()
    }

    useEscape(open, () => closeMenu())
    const zIndex = usePaintLayer(open)
    useOutsideClick([triggerRef, menuRef], () => closeMenu(false), open)

    const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event)
      if (event.defaultPrevented || open) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        openMenu()
      }
    }

    const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const last = models.length - 1
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          setActiveIndex((i) => (i >= last ? 0 : i + 1))
          break
        case 'ArrowUp':
          event.preventDefault()
          setActiveIndex((i) => (i <= 0 ? last : i - 1))
          break
        case 'Home':
          event.preventDefault()
          setActiveIndex(0)
          break
        case 'End':
          event.preventDefault()
          setActiveIndex(last)
          break
        case 'Enter':
        case ' ':
          event.preventDefault()
          choose(activeIndex)
          break
        case 'Tab':
          // Hand focus back to the button and let Tab move on from there.
          closeMenu()
          break
      }
    }

    return (
      <>
        <button
          ref={setTriggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          onClick={(event) => {
            onClick?.(event)
            if (event.defaultPrevented) return
            if (open) closeMenu()
            else openMenu()
          }}
          onKeyDown={handleTriggerKeyDown}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border transition-all duration-150 cursor-pointer select-none text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
            compact ? 'h-8 px-3 text-xs' : 'h-9 px-3.5 text-sm',
            open
              ? 'bg-[var(--mt-bg-hover)] border-[var(--mt-border-strong)]'
              : 'bg-[var(--mt-bg-surface)] border-[var(--mt-border-default)] hover:bg-[var(--mt-bg-hover)]',
            className,
          )}
          {...props}
        >
          <span className="text-[var(--mt-text-secondary)]">
            <ModelIcon kind={selected?.icon} />
          </span>
          <span className="font-medium tracking-tight">{selected?.name ?? 'Select model'}</span>
          {!compact && selected?.tag && (
            <span className="motet-reveal-inline-flex rounded-full bg-[var(--mt-bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--mt-text-secondary)]">
              {selected.tag}
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 text-[var(--mt-text-tertiary)] transition-transform duration-150',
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
              className="w-[316px] rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] p-1.5 motet-animate-fade-in"
            >
              <div className="px-2.5 py-1.5 flex items-center justify-between">
                <span
                  id={labelId}
                  className="text-[11px] font-medium uppercase tracking-wider text-[var(--mt-text-tertiary)]"
                >
                  Select model
                </span>
                <span className="font-mono text-[10px] text-[var(--mt-text-tertiary)]">
                  {models.length} available
                </span>
              </div>
              <div
                ref={focusListbox}
                id={listId}
                role="listbox"
                tabIndex={-1}
                aria-labelledby={labelId}
                aria-activedescendant={optionId(activeIndex)}
                onKeyDown={handleListKeyDown}
                className="flex flex-col gap-0.5 focus-visible:outline-none"
              >
                {models.map((model, index) => {
                  const isSelected = model.id === selected?.id
                  return (
                    <div
                      key={model.id}
                      id={optionId(index)}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => choose(index)}
                      onMouseMove={() => index !== activeIndex && setActiveIndex(index)}
                      className={cn(
                        'flex items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-[var(--mt-bg-hover)]'
                          : index === activeIndex && 'bg-[var(--mt-bg-elevated)]',
                      )}
                    >
                      <div
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                          isSelected
                            ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border-transparent'
                            : 'bg-[var(--mt-bg-subtle)] text-[var(--mt-text-secondary)] border-[var(--mt-border-subtle)]',
                        )}
                      >
                        <ModelIcon kind={model.icon} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[var(--mt-text-primary)] truncate">
                            {model.name}
                          </span>
                          {isSelected && (
                            <Check
                              className="h-3.5 w-3.5 text-[var(--mt-text-primary)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        {model.description && (
                          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--mt-text-secondary)]">
                            {model.description}
                          </p>
                        )}
                        {(model.tag || model.contextWindow || model.latency) && (
                          <div className="mt-1.5 flex items-center gap-1.5">
                            {model.tag && <Badge variant="outline">{model.tag}</Badge>}
                            {(model.contextWindow || model.latency) && (
                              <span className="font-mono text-[10px] text-[var(--mt-text-tertiary)]">
                                {[model.contextWindow, model.latency].filter(Boolean).join(' · ')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </MotetPortal>
        )}
      </>
    )
  },
)
