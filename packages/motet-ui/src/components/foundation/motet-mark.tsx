import { forwardRef, useId, type SVGAttributes } from 'react'

export interface MotetMarkProps
  extends Omit<SVGAttributes<SVGSVGElement>, 'width' | 'height' | 'children'> {
  /** Width and height in px. Defaults to 24. */
  size?: number
  /** Accessible name. Without one the mark is decorative (`aria-hidden`). */
  title?: string
}

/*
 * Geometry ("folded ribbon"): four panels of a ribbon folded into an M on a
 * 32-unit grid. The two outer pillars carry full ink; the two inner panels
 * turn inward and are drawn in the same colour at two alphas, so the fold
 * reads as light on Obsidian and as shadow on Paper. Filled, not stroked,
 * so the silhouette holds down to 13px.
 */
const VIEWBOX = '0 0 32 32'
const PANELS = [
  { d: 'M4 27V9.2L10 5V27Z' },
  { d: 'M10 5L16 13.5V23L10 14.5Z', fillOpacity: 0.36 },
  { d: 'M16 13.5L22 5V14.5L16 23Z', fillOpacity: 0.68 },
  { d: 'M22 5L28 9.2V27H22Z' },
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
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...a11y}
      {...props}
    >
      {title && <title id={titleId}>{title}</title>}
      {PANELS.map(({ d, fillOpacity }) => (
        <path key={d} d={d} fillOpacity={fillOpacity} />
      ))}
    </svg>
  )
})
