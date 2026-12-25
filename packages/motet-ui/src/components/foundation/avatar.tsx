'use client'

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

type AvatarSize = 'sm' | 'md' | 'lg'

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  /** Display name; initials and the default accessible name come from it. */
  name?: string
  /** Decorative node shown instead of initials. */
  icon?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** Overrides the accessible name. */
  label?: string
}

// 'md' matches the 28px ChatMessage avatar slot; the others step around it.
const sizeStyles: Record<AvatarSize, string> = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-7 w-7 text-[11px]',
  lg: 'h-9 w-9 text-xs',
}

/** First character of up to two words, so the label never outgrows the circle. */
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/** Monochrome initials or a host icon. No images are loaded or cached. */
export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(function Avatar(
  { name, icon, size = 'md', label, className, children, ...props },
  ref,
) {
  const accessibleName = label ?? name
  const labelled = accessibleName !== undefined
  const content = icon ?? (name ? initials(name) : null)

  return (
    <div
      ref={ref}
      role={labelled ? 'img' : undefined}
      aria-label={labelled ? accessibleName : undefined}
      aria-hidden={labelled ? undefined : 'true'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] font-medium leading-none text-[var(--mt-text-primary)]',
        sizeStyles[size],
        className,
      )}
      {...props}
    >
      {content != null && (
        <span aria-hidden="true" className="inline-flex items-center justify-center">
          {content}
        </span>
      )}
      {children}
    </div>
  )
})
