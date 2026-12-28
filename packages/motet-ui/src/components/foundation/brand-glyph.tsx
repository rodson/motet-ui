import { forwardRef, type SVGAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface BrandGlyphProps extends Omit<SVGAttributes<SVGSVGElement>, 'width' | 'height'> {
  size?: number
  spinning?: boolean
}

/**
 * Minimalist geometric orbital mark; pass it as `ChatMessage`'s `avatar` when
 * you want one. There is no avatar by default.
 * Decorative (`aria-hidden`) unless the host overrides it.
 */
export const BrandGlyph = forwardRef<SVGSVGElement, BrandGlyphProps>(function BrandGlyph(
  { size = 20, className, spinning = false, ...props },
  ref,
) {
  return (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(spinning && 'animate-spin motion-reduce:animate-none', className)}
      aria-hidden="true"
      {...props}
    >
      <circle
        cx="12"
        cy="12"
        r="8.75"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeOpacity="0.92"
      />
      <path d="M6.5 17.5L17.5 6.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="12" r="2.25" fill="currentColor" />
    </svg>
  )
})
