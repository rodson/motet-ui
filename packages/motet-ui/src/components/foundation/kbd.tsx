import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type KbdProps = HTMLAttributes<HTMLElement>

export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(
  { className, children, ...props },
  ref,
) {
  return (
    <kbd
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center rounded-md border border-[var(--mt-border-default)] bg-[var(--mt-bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-[var(--mt-text-secondary)]',
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  )
})
