import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  leftIcon?: ReactNode
  rightSlot?: ReactNode
  mono?: boolean
}

/**
 * `className` merges onto the outer wrapper (the root); `ref` and the remaining
 * props go to the `<input>` itself.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    leftIcon,
    rightSlot,
    mono = false,
    className,
    id: idProp,
    'aria-describedby': describedByProp,
    ...props
  },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  const errorId = `${id}-error`
  const describedBy = [describedByProp, error ? errorId : undefined].filter(Boolean).join(' ')

  return (
    <div className={cn('flex flex-col gap-1.5 w-full', className)}>
      {label && (
        <div className="flex items-center justify-between">
          <label htmlFor={id} className="text-xs font-medium text-[var(--mt-text-secondary)]">
            {label}
          </label>
          {hint && <span className="text-[11px] text-[var(--mt-text-tertiary)]">{hint}</span>}
        </div>
      )}
      <div
        className={cn(
          'group flex items-center gap-2 rounded-xl border bg-[var(--mt-bg-surface)] px-3 h-10 transition-all',
          error
            ? 'border-[var(--mt-status-danger)]/60 focus-within:border-[var(--mt-status-danger)]'
            : 'border-[var(--mt-border-default)] hover:border-[var(--mt-border-strong)] focus-within:border-[var(--mt-text-primary)]',
        )}
      >
        {leftIcon && (
          <span className="text-[var(--mt-text-tertiary)] group-focus-within:text-[var(--mt-text-secondary)] shrink-0">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'w-full bg-transparent text-sm text-[var(--mt-text-primary)] placeholder:text-[var(--mt-text-tertiary)] focus:outline-none',
            mono && 'font-mono text-[13px]',
          )}
          {...props}
        />
        {rightSlot && <div className="shrink-0 flex items-center">{rightSlot}</div>}
      </div>
      {error && (
        <p id={errorId} className="text-xs text-[var(--mt-status-danger)]">
          {error}
        </p>
      )}
    </div>
  )
})
