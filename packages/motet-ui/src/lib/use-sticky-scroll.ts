'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { RefObject } from 'react'

export interface UseStickyScrollOptions {
  /** Distance from the bottom (px) within which the container keeps following. Default 48. */
  threshold?: number
}

export function useStickyScroll<T extends HTMLElement = HTMLDivElement>(
  options: UseStickyScrollOptions = {},
): { ref: RefObject<T | null>; follow: (force?: boolean) => void } {
  const { threshold = 48 } = options
  const ref = useRef<T | null>(null)
  const stick = useRef(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onScroll = () => {
      stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < threshold
    }
    el.addEventListener('scroll', onScroll)
    return () => el.removeEventListener('scroll', onScroll)
  }, [threshold])

  const follow = useCallback((force?: boolean) => {
    const el = ref.current
    if (!el) return
    if (force === true) stick.current = true
    if (stick.current) el.scrollTop = el.scrollHeight
  }, [])

  return { ref, follow }
}
