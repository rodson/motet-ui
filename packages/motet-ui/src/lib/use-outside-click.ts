'use client'

import { type RefObject, useEffect, useRef } from 'react'

type ElementRef = RefObject<HTMLElement | null>

/**
 * Calls `onOutside` when a pointer press lands outside `ref` (or outside every
 * ref when an array is given, e.g. a popover and its trigger) while `active`.
 */
export function useOutsideClick(
  ref: ElementRef | ElementRef[],
  onOutside: (event: MouseEvent | TouchEvent) => void,
  active = true,
): void {
  const latest = useRef({ ref, onOutside })
  useEffect(() => {
    latest.current = { ref, onOutside }
  })

  useEffect(() => {
    if (!active) return
    const handler = (event: MouseEvent | TouchEvent) => {
      const refs = Array.isArray(latest.current.ref) ? latest.current.ref : [latest.current.ref]
      const target = event.target
      if (!(target instanceof Node)) return
      if (refs.some((r) => r.current?.contains(target))) return
      latest.current.onOutside(event)
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('touchstart', handler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('touchstart', handler)
    }
  }, [active])
}
