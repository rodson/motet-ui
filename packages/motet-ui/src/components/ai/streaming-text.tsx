import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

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
      {streaming && <span className="motet-streaming-cursor" aria-hidden="true" />}
    </div>
  )
})
