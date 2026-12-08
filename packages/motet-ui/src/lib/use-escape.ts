'use client'

import { useEffect, useRef } from 'react'
import { isTopLayer, pushLayer } from './layer-stack'

/**
 * Calls `onEscape` once per Escape key press while `active`. With stacked
 * layers only the top-most active one handles the press, and a press that was
 * already `preventDefault`ed is ignored.
 */
export function useEscape(active: boolean, onEscape: () => void): void {
  const latest = useRef(onEscape)
  useEffect(() => {
    latest.current = onEscape
  })

  useEffect(() => {
    if (!active) return
    const layer = {}
    const unregister = pushLayer('escape', layer)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return
      if (isTopLayer('escape', layer)) latest.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      unregister()
    }
  }, [active])
}
