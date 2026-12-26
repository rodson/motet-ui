'use client'

import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'rect' | 'circle'
  /** Number of text rows; only the `text` variant draws more than one. */
  lines?: number
  width?: number | string
  height?: number | string
}

const MAX_SKELETON_LINES = 20
const box = 'bg-[var(--mt-bg-elevated)] motet-animate-fade-in'
const shape: Record<'text' | 'rect' | 'circle', string> = {
  text: 'h-3 w-full rounded-[3px]',
  rect: 'h-16 w-full rounded-lg',
  circle: 'h-10 w-10 rounded-full',
}

const cssLength = (value: number | string | undefined) =>
  typeof value === 'number' ? `${value}px` : value

/** A decorative loading placeholder. The host owns when it appears and disappears. */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { variant = 'text', lines = 1, width, height, className, style, ...props },
  ref,
) {
  const count =
    variant === 'text' && Number.isFinite(lines)
      ? Math.min(MAX_SKELETON_LINES, Math.max(1, Math.floor(lines)))
      : 1
  const widthValue = cssLength(width)
  const heightValue = cssLength(height)
  const rootStyle: CSSProperties = {
    ...style,
    ...(widthValue !== undefined ? { width: widthValue } : {}),
  }

  if (count === 1) {
    return (
      <div
        ref={ref}
        {...props}
        aria-hidden="true"
        className={cn(box, shape[variant], className)}
        style={{
          ...rootStyle,
          ...(heightValue !== undefined ? { height: heightValue } : {}),
        }}
      />
    )
  }

  return (
    <div
      ref={ref}
      {...props}
      aria-hidden="true"
      className={cn('flex flex-col gap-2', className)}
      style={rootStyle}
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={cn(box, shape.text, index === count - 1 && 'w-4/5')}
          style={heightValue !== undefined ? { height: heightValue } : undefined}
        />
      ))}
    </div>
  )
})
