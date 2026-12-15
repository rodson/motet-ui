'use client'

import { forwardRef, type SelectHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'

export interface AIModelOption {
  id: string
  name: string
  /** Shown but not selectable. */
  disabled?: boolean
}

/** Neutral example data; replace with your own models. */
export const DEFAULT_MODELS: AIModelOption[] = [
  { id: 'deep-reasoning', name: 'Deep Reasoning' },
  { id: 'balanced', name: 'Balanced' },
  { id: 'compute', name: 'Compute' },
  { id: 'fast', name: 'Fast' },
]

export interface ModelSelectorProps
  extends Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    'value' | 'defaultValue' | 'onChange' | 'children'
  > {
  models?: AIModelOption[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  /**
   * Accepted and ignored until the docs demos drop it; the native select has
   * one layout.
   */
  align?: 'left' | 'right'
  compact?: boolean
  itemLayout?: 'detailed' | 'name-only'
}

export const ModelSelector = forwardRef<HTMLSelectElement, ModelSelectorProps>(
  function ModelSelector(
    {
      models = DEFAULT_MODELS,
      value: valueProp,
      defaultValue,
      onChange,
      // Accepted for compatibility and deliberately not forwarded to the DOM.
      align: _align,
      compact: _compact,
      itemLayout: _itemLayout,
      className,
      'aria-label': ariaLabel,
      ...props
    },
    ref,
  ) {
    const [value, setValue] = useControllableState<string>({
      value: valueProp,
      defaultValue: defaultValue ?? models[0]?.id ?? '',
      onChange,
    })
    // The fallback name would override a host `<label htmlFor>` or `aria-labelledby`.
    const hostLabelled = props.id !== undefined || props['aria-labelledby'] !== undefined

    return (
      <select
        ref={ref}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={ariaLabel ?? (hostLabelled ? undefined : 'Select model')}
        className={cn(
          'inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-3 text-xs font-medium text-[var(--mt-text-primary)] transition-colors hover:border-[var(--mt-border-strong)] hover:bg-[var(--mt-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
          className,
        )}
        {...props}
      >
        {models.map((model) => (
          <option key={model.id} value={model.id} disabled={model.disabled}>
            {model.name}
          </option>
        ))}
      </select>
    )
  },
)
