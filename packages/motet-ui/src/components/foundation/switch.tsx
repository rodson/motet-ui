'use client'

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'

export type SwitchSize = 'sm' | 'md'

export interface SwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role' | 'defaultChecked'> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  size?: SwitchSize
  label?: string
  description?: string
}

const trackSize: Record<SwitchSize, string> = {
  sm: 'h-5 w-8',
  md: 'h-6 w-10',
}
const thumbSize: Record<SwitchSize, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
}
const thumbOn: Record<SwitchSize, string> = {
  sm: 'translate-x-4',
  md: 'translate-x-5',
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  {
    checked: checkedProp,
    defaultChecked = false,
    onCheckedChange,
    size = 'md',
    label,
    description,
    disabled = false,
    type = 'button',
    className,
    onClick,
    ...props
  },
  ref,
) {
  const [checked, setChecked] = useControllableState({
    value: checkedProp,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  })

  return (
    <button
      ref={ref}
      type={type}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setChecked(!checked)
      }}
      className={cn(
        'flex items-center justify-between gap-4 text-left w-full cursor-pointer select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] rounded-full',
        disabled && 'opacity-45 pointer-events-none',
        className,
      )}
      {...props}
    >
      {(label || description) && (
        <span className="flex flex-col gap-0.5">
          {label && (
            <span className="text-sm font-medium text-[var(--mt-text-primary)]">{label}</span>
          )}
          {description && (
            <span className="text-xs text-[var(--mt-text-tertiary)] leading-relaxed">
              {description}
            </span>
          )}
        </span>
      )}
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-200',
          trackSize[size],
          checked
            ? 'bg-[var(--mt-accent-solid)] border-transparent'
            : 'bg-[var(--mt-bg-subtle)] border-[var(--mt-border-default)]',
        )}
      >
        <span
          className={cn(
            'inline-block rounded-full transition-transform duration-200',
            thumbSize[size],
            checked
              ? cn(thumbOn[size], 'bg-[var(--mt-accent-solid-fg)]')
              : 'translate-x-1 bg-[var(--mt-text-secondary)]',
          )}
        />
      </span>
    </button>
  )
})
