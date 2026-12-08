'use client'

import { Check } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { MotetPortal } from '../../lib/portal'

export interface ToastProps {
  message: ReactNode
  actionLabel?: string
  onAction?: () => void
  open: boolean
  /** Reserved for the host; Toast is fully controlled and never closes itself. */
  onOpenChange?: (open: boolean) => void
  icon?: ReactNode
}

/**
 * Controlled toast. No internal timers: the host decides when `open` flips.
 * Rendered through a portal; a zero-size inline anchor lets the portal inherit
 * the surrounding Motet theme.
 */
export function Toast({ message, actionLabel, onAction, open, icon }: ToastProps) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  return (
    <>
      <span ref={anchorRef} aria-hidden="true" style={{ display: 'none' }} />
      {open && (
        <MotetPortal themeFrom={anchorRef}>
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 motet-animate-fade-in">
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-accent-solid)] px-4 py-2 text-xs font-medium text-[var(--mt-accent-solid-fg)] shadow-xl"
            >
              {icon ?? <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{message}</span>
              {actionLabel && (
                <button
                  type="button"
                  onClick={onAction}
                  className="ml-1 cursor-pointer font-semibold underline underline-offset-2 opacity-90 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-accent-solid-fg)] rounded-sm"
                >
                  {actionLabel}
                </button>
              )}
            </div>
          </div>
        </MotetPortal>
      )}
    </>
  )
}
