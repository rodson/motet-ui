'use client'

import { X } from 'lucide-react'
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { OverlayShell } from './overlay-shell'

export interface SlideOverDrawerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  headerBadge?: ReactNode
  footer?: ReactNode
  width?: 'sm' | 'md' | 'lg'
  children: ReactNode
}

const widthMap = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
}

/**
 * Right-hand inspector panel. `className` and rest props land on the dialog
 * panel (the portaled backdrop is internal).
 */
export const SlideOverDrawer = forwardRef<HTMLDivElement, SlideOverDrawerProps>(function SlideOverDrawer(
  { open, onClose, title, subtitle, headerBadge, footer, width = 'md', children, className, ...props },
  ref,
) {
  const uid = useId()
  const titleId = `${uid}-title`
  const subtitleId = `${uid}-subtitle`
  return (
    <OverlayShell
      ref={ref}
      open={open}
      onClose={onClose}
      backdropClassName="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs motet-animate-fade-in"
      {...props}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      className={cn(
        'flex h-full w-full flex-col border-l border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]',
        widthMap[width],
        className,
      )}
      style={{ boxShadow: 'var(--mt-shadow-popover)', ...props.style }}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--mt-border-subtle)] px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3
              id={titleId}
              className="text-[15px] font-semibold tracking-tight text-[var(--mt-text-primary)] truncate"
            >
              {title}
            </h3>
            {headerBadge}
          </div>
          {subtitle && (
            <p
              id={subtitleId}
              className="mt-1 font-mono text-[11.5px] text-[var(--mt-text-tertiary)] truncate"
            >
              {subtitle}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          aria-label="Close drawer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

      {footer && (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)] px-5 py-3">
          {footer}
        </div>
      )}
    </OverlayShell>
  )
})
