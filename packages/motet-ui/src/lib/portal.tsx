'use client'

import { type ReactNode, type RefObject, useEffect, useState } from 'react'
import { type ReactPortal } from 'react'
import { createPortal } from 'react-dom'

export interface MotetPortalProps {
  children: ReactNode
  /** Element whose closest `.motet` ancestor supplies `data-mt-theme`. */
  themeFrom?: RefObject<HTMLElement | null>
  /** Portal target. Defaults to `document.body`. */
  container?: HTMLElement | null
}

/**
 * Portals overlays out of the tree while keeping Motet's scoped styles and
 * theme: the content is wrapped in its own `.motet` root that copies the theme
 * from `themeFrom`'s closest `.motet` ancestor. Renders nothing on the server
 * and on the first client render.
 *
 * The theme is read on render, so it follows the source once the portal
 * re-renders; it is not observed continuously.
 */
export function MotetPortal({
  children,
  themeFrom,
  container,
}: MotetPortalProps): ReactPortal | null {
  const [mounted, setMounted] = useState(false)
  // The mount flag must be set after mount: createPortal needs `document`, which the server render lacks.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])
  if (!mounted) return null

  const theme =
    themeFrom?.current?.closest<HTMLElement>('.motet')?.getAttribute('data-mt-theme') ?? undefined

  return createPortal(
    <div className="motet" data-mt-theme={theme} data-motet-portal="">
      {children}
    </div>,
    container ?? document.body,
  )
}
