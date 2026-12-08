'use client'

import { X } from 'lucide-react'
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { OverlayShell } from './overlay-shell'

export interface ModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
}

const widthMap = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
}

/**
 * Centered modal dialog. `className` and rest props land on the dialog panel
 * (the portaled backdrop is internal).
 */
export const Modal = forwardRef<HTMLDivElement, ModalProps>(function Modal(
  { open, onClose, title, description, footer, size = 'md', children, className, ...props },
  ref,
) {
  const uid = useId()
  const titleId = `${uid}-title`
  const descriptionId = `${uid}-description`
  return (
    <OverlayShell
      ref={ref}
      open={open}
      onClose={onClose}
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 motet-animate-fade-in"
      {...props}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        'w-full overflow-hidden rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]',
        widthMap[size],
        className,
      )}
      style={{ boxShadow: 'var(--mt-shadow-popover)', ...props.style }}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--mt-border-subtle)] px-5 py-4">
        <div>
          <h3
            id={titleId}
            className="text-[15px] font-semibold tracking-tight text-[var(--mt-text-primary)]"
          >
            {title}
          </h3>
          {description && (
            <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-[var(--mt-text-secondary)]">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="px-5 py-4">{children}</div>

      {footer && (
        <div className="flex items-center justify-end gap-2 border-t border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)] px-5 py-3">
          {footer}
        </div>
      )}
    </OverlayShell>
  )
})
