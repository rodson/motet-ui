'use client'

import { ArrowDown } from 'lucide-react'
import { forwardRef, useCallback, type HTMLAttributes, type ReactNode } from 'react'
import { useStickyScroll } from '../../lib/use-sticky-scroll'
import { DEFAULT_MOTET_LABELS, useMotetLabels } from '../../lib/motet-labels'
import { cn } from '../../lib/utils'

export interface ConversationProps extends HTMLAttributes<HTMLDivElement> {
  /** The message list; the host owns its content. */
  children?: ReactNode
  /** Distance from the bottom (px) within which the container keeps following. Default 48. */
  stickThreshold?: number
  /** Values that mean new content: a change in any of them follows the bottom. */
  deps?: readonly unknown[]
}

/** `aria-label` needs a string; non-text provider labels keep English. */
function labelText(label: ReactNode, fallback: string): string {
  return typeof label === 'string' || typeof label === 'number' ? String(label) : fallback
}

/** A scrollable log for a host-owned message list, with a follow affordance. */
export const Conversation = forwardRef<HTMLDivElement, ConversationProps>(function Conversation(
  { children, stickThreshold = 48, deps, className, ...props },
  ref,
) {
  const { ref: scrollRef, follow, isStuck } = useStickyScroll<HTMLDivElement>({
    threshold: stickThreshold,
    deps,
  })
  const providerLabels = useMotetLabels()
  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      scrollRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [scrollRef, ref],
  )

  return (
    <div
      ref={setRefs}
      data-slot="conversation"
      {...props}
      role="log"
      className={cn('relative h-full min-h-0 overflow-y-auto overscroll-contain', className)}
    >
      {children}
      {/* A stable row outside the log's live announcements: showing or hiding
          the button is never read as a new message. The zero-height sticky row
          adds nothing to scrollHeight, so the hook's bottom math is unchanged. */}
      <div
        aria-live="off"
        className="sticky bottom-3 z-10 flex h-0 justify-center pointer-events-none"
      >
        {!isStuck && (
          <button
            type="button"
            aria-label={labelText(
              providerLabels.scrollToBottom,
              DEFAULT_MOTET_LABELS.scrollToBottom,
            )}
            onClick={() => follow(true)}
            className={cn(
              '-translate-y-full inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full',
              'border border-[var(--mt-border-default)] bg-[var(--mt-bg-elevated)] text-[var(--mt-text-secondary)]',
              'hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] pointer-events-auto',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
            )}
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
})
