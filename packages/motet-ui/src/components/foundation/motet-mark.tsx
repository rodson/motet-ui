import { forwardRef, useId, type SVGAttributes } from 'react'

export interface MotetMarkProps
  extends Omit<SVGAttributes<SVGSVGElement>, 'width' | 'height' | 'children'> {
  /** Width and height in px. Defaults to 24. */
  size?: number
  /** Accessible name. Without one the mark is decorative (`aria-hidden`). */
  title?: string
}

/*
 * Geometry ("circular meridians"): a ring and three concentric arcs on a 32-unit
 * grid, centred at 16,16. Each arc spans 270°; the 90° openings step round by
 * 120° from the outside in, so the three voices never line up.
 */
const VIEWBOX = '0 0 32 32'
const RING = { cx: 16, cy: 16, r: 14 }
const ARCS = [
  'M26.5 16A10.5 10.5 0 1 1 16 5.5',
  'M12.5 22.06A7 7 0 1 1 22.06 19.5',
  'M14.25 12.97A3.5 3.5 0 1 1 12.97 17.75',
]

/** Motet's logo mark. Monochrome: it draws in `currentColor`. */
export const MotetMark = forwardRef<SVGSVGElement, MotetMarkProps>(function MotetMark(
  { size = 24, title, className, ...props },
  ref,
) {
  const titleId = useId()
  const a11y = title
    ? { role: 'img', 'aria-labelledby': titleId }
    : { 'aria-hidden': true as const, focusable: 'false' as const }

  return (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox={VIEWBOX}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...a11y}
      {...props}
    >
      {title && <title id={titleId}>{title}</title>}
      <circle {...RING} stroke="currentColor" strokeWidth="1.75" />
      {ARCS.map((d) => (
        <path key={d} d={d} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      ))}
    </svg>
  )
})
