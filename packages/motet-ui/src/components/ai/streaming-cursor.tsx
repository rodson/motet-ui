'use client'

import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type StreamingCursorProps = HTMLAttributes<HTMLSpanElement>

/** The blinking cursor shown at the end of text that is still arriving. Decorative. */
export function StreamingCursor({ className, ...props }: StreamingCursorProps) {
  return <span className={cn('motet-streaming-cursor', className)} aria-hidden="true" {...props} />
}
