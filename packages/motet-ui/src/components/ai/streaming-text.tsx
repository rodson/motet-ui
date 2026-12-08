import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type StreamingCursorProps = HTMLAttributes<HTMLSpanElement>

/** The blinking cursor shown at the end of text that is still arriving. Decorative. */
export function StreamingCursor({ className, ...props }: StreamingCursorProps) {
  return <span className={cn('motet-streaming-cursor', className)} aria-hidden="true" {...props} />
}

export interface StreamingTextProps extends HTMLAttributes<HTMLDivElement> {
  text: string
  /** Shows a trailing cursor while the text is still arriving. */
  streaming?: boolean
}

export const StreamingText = forwardRef<HTMLDivElement, StreamingTextProps>(function StreamingText(
  { text, streaming = false, className, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cn('whitespace-pre-wrap', className)} {...props}>
      {text}
      {streaming && <StreamingCursor />}
    </div>
  )
})
