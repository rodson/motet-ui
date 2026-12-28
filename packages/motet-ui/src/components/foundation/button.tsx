import { Loader2 } from 'lucide-react'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Kbd } from './kbd'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  pill?: boolean
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  /** Keyboard hint rendered as a `<kbd>` inside the button. */
  shortcut?: string
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] hover:bg-[var(--mt-accent-solid-hover)] border border-transparent shadow-xs',
  secondary:
    'bg-[var(--mt-bg-subtle)] text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)] border border-[var(--mt-border-subtle)]',
  outline:
    'bg-transparent text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)] border border-[var(--mt-border-default)] hover:border-[var(--mt-border-strong)]',
  ghost:
    'bg-transparent text-[var(--mt-text-secondary)] hover:text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)] border border-transparent',
  danger:
    'bg-[var(--mt-status-danger-bg)] text-[var(--mt-status-danger)] hover:brightness-110 border border-[var(--mt-status-danger)]/25',
}

const sizeStyles: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1.5',
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
  icon: 'h-8 w-8 p-0 justify-center',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    pill = false,
    loading = false,
    leftIcon,
    rightIcon,
    shortcut,
    type = 'button',
    disabled,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium whitespace-nowrap transition-all duration-150 select-none cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
        'disabled:opacity-45 disabled:pointer-events-none active:scale-[0.98]',
        pill ? 'rounded-full' : size === 'icon' ? 'rounded-lg' : 'rounded-xl',
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
      )}
      {children}
      {rightIcon && !loading && (
        <span className="shrink-0 inline-flex items-center">{rightIcon}</span>
      )}
      {shortcut && (
        <Kbd
          className={cn(
            'ml-1 font-mono text-[10px] opacity-65 px-1 py-0.5 rounded leading-normal',
            variant === 'primary'
              ? 'bg-black/15 border-transparent text-inherit'
              : 'bg-[var(--mt-bg-elevated)] border border-[var(--mt-border-subtle)]',
          )}
        >
          {shortcut}
        </Kbd>
      )}
    </button>
  )
})
