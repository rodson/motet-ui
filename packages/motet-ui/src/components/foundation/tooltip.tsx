'use client'

import {
  cloneElement,
  Fragment,
  isValidElement,
  useCallback,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { MotetPortal } from '../../lib/portal'
import { usePosition } from '../../lib/position'
import { useEscape } from '../../lib/use-escape'
import { usePaintLayer } from '../../lib/use-paint-layer'

export interface TooltipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'content'> {
  content: ReactNode
  side?: 'top' | 'bottom' | 'left' | 'right'
  /** Optional keyboard hint shown after the content. */
  shortcut?: string
  children: ReactNode
}

/**
 * Hover / keyboard-focus tooltip. The bubble is portalled and positioned with
 * `usePosition`; Escape dismisses it (without reaching an underlying modal).
 * The trigger (the single child element, else the wrapper) is described by the
 * bubble while it is open.
 */
export function Tooltip({
  content,
  side = 'top',
  shortcut,
  children,
  className,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: TooltipProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const floatingRef = useRef<HTMLElement | null>(null)
  // The bubble mounts a render after `open` flips (the portal is mount-gated),
  // so attaching it must re-render this component for `usePosition` to see it.
  const [, setAttached] = useState<HTMLElement | null>(null)
  const attachFloating = useCallback((node: HTMLDivElement | null) => {
    floatingRef.current = node
    setAttached(node)
  }, [])

  const { floatingStyles } = usePosition(wrapperRef, floatingRef, { placement: side, offset: 8 })
  useEscape(open, () => setOpen(false))
  const zIndex = usePaintLayer(open)

  const trigger =
    isValidElement(children) && children.type !== Fragment
      ? (children as ReactElement<{ 'aria-describedby'?: string }>)
      : null
  const describedBy = open ? id : undefined
  const triggerContent = trigger
    ? cloneElement(trigger, {
        'aria-describedby':
          [trigger.props['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined,
      })
    : children

  return (
    <span
      ref={wrapperRef}
      className={cn('relative inline-flex', className)}
      aria-describedby={trigger ? undefined : describedBy}
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        setOpen(true)
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        setOpen(false)
      }}
      onFocus={(event) => {
        onFocus?.(event)
        setOpen(true)
      }}
      onBlur={(event) => {
        onBlur?.(event)
        setOpen(false)
      }}
      {...props}
    >
      {triggerContent}
      {open && (
        <MotetPortal themeFrom={wrapperRef}>
          <div ref={attachFloating} style={{ ...floatingStyles, zIndex }} className="pointer-events-none">
            <span
              id={id}
              role="tooltip"
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--mt-accent-solid)] px-2.5 py-1 text-[11px] font-medium text-[var(--mt-accent-solid-fg)] shadow-lg"
            >
              <span>{content}</span>
              {shortcut && <span className="font-mono opacity-70">{shortcut}</span>}
            </span>
          </div>
        </MotetPortal>
      )}
    </span>
  )
}
