'use client'

import { Check, Minus } from 'lucide-react'
import { forwardRef, useId, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'

type CheckboxSize = 'sm' | 'md'

export interface CheckboxProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role' | 'defaultChecked'> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  /** Host-owned mixed state. Stays mixed until the host stops passing it. */
  indeterminate?: boolean
  size?: CheckboxSize
  label?: string
  description?: string
}

const boxSize: Record<CheckboxSize, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
}
const markSize: Record<CheckboxSize, string> = {
  sm: 'h-2.5 w-2.5',
  md: 'h-3 w-3',
}
const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  {
    checked: checkedProp,
    defaultChecked = false,
    onCheckedChange,
    indeterminate = false,
    size = 'md',
    label,
    description,
    disabled = false,
    type = 'button',
    className,
    onClick,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...props
  },
  ref,
) {
  const [checked, setChecked] = useControllableState({
    value: checkedProp,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  })
  const labelId = useId()
  const descriptionId = useId()
  const on = checked || indeterminate
  const labelledBy = label && !ariaLabel && !ariaLabelledBy ? labelId : ariaLabelledBy

  return (
    <button
      ref={ref}
      type={type}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={description ? (ariaDescribedBy ?? descriptionId) : ariaDescribedBy}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setChecked(indeterminate ? true : !checked)
      }}
      className={cn(
        'inline-flex items-start gap-2.5 text-left cursor-pointer select-none rounded-sm',
        focusRing,
        disabled && 'opacity-45 pointer-events-none',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex shrink-0 items-center justify-center rounded-[5px] border transition-colors',
          boxSize[size],
          on
            ? 'bg-[var(--mt-accent-solid)] border-transparent text-[var(--mt-accent-solid-fg)]'
            : 'bg-transparent border-[var(--mt-border-strong)] hover:border-[var(--mt-text-primary)]',
        )}
      >
        {indeterminate ? (
          <Minus className={cn(markSize[size], 'stroke-[2.75]')} aria-hidden="true" />
        ) : (
          checked && <Check className={cn(markSize[size], 'stroke-[2.75]')} aria-hidden="true" />
        )}
      </span>
      {(label || description) && (
        <span className="flex flex-col gap-0.5">
          {label && (
            <span
              id={labelId}
              className="text-sm font-medium text-[var(--mt-text-primary)]"
            >
              {label}
            </span>
          )}
          {description && (
            <span
              id={descriptionId}
              className="text-xs leading-relaxed text-[var(--mt-text-tertiary)]"
            >
              {description}
            </span>
          )}
        </span>
      )}
    </button>
  )
})
