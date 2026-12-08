'use client'

import { forwardRef, useCallback, useRef, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { useFocusTrap } from '../../lib/focus-trap'
import { MotetPortal } from '../../lib/portal'
import { useEscape } from '../../lib/use-escape'

export interface OverlayShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  open: boolean
  onClose: () => void
  backdropClassName: string
  children: ReactNode
}

/**
 * Internal plumbing shared by `Modal` and `SlideOverDrawer`: portal with theme
 * inheritance, backdrop, focus trap, Escape, `role="dialog"`. Not exported
 * from the package.
 */
export const OverlayShell = forwardRef<HTMLDivElement, OverlayShellProps>(function OverlayShell(
  { open, onClose, backdropClassName, children, ...panelProps },
  ref,
) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  return (
    <>
      {/* Zero-size anchor so the portal can inherit the surrounding Motet theme. */}
      <span ref={anchorRef} aria-hidden="true" style={{ display: 'none' }} />
      {open && (
        <MotetPortal themeFrom={anchorRef}>
          <OverlayPanel
            ref={ref}
            onClose={onClose}
            backdropClassName={backdropClassName}
            {...panelProps}
          >
            {children}
          </OverlayPanel>
        </MotetPortal>
      )}
    </>
  )
})

const OverlayPanel = forwardRef<HTMLDivElement, Omit<OverlayShellProps, 'open'>>(function OverlayPanel(
  { onClose, backdropClassName, children, ...panelProps },
  forwardedRef,
) {
  const panelRef = useRef<HTMLDivElement>(null)
  useFocusTrap(true, panelRef)
  useEscape(true, onClose)

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      panelRef.current = node
      assignRef(forwardedRef, node)
    },
    [forwardedRef],
  )

  return (
    <div
      className={backdropClassName}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div ref={setRef} role="dialog" aria-modal="true" {...panelProps}>
        {children}
      </div>
    </div>
  )
})

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) (ref as { current: T | null }).current = value
}
