'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

/** `useLayoutEffect` warns on the server in React 18; it is a no-op there anyway. */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export interface UseStickyScrollOptions {
  /** Distance from the bottom (px) within which the container keeps following. Default 48. */
  threshold?: number
  /** Values that mean new content: a change in any of them calls `follow()`. */
  deps?: readonly unknown[]
}

interface Binding {
  el: HTMLElement | null
  off: () => void
}

const UNBOUND: Binding = { el: null, off: () => {} }

export function useStickyScroll<T extends HTMLElement = HTMLDivElement>(
  options: UseStickyScrollOptions = {},
): { ref: RefObject<T | null>; follow: (force?: boolean) => void; isStuck: boolean } {
  const { threshold = 48, deps } = options
  const ref = useRef<T | null>(null)
  const stick = useRef(true)
  // Mirrors `stick.current` for hosts that render a "scroll to bottom" affordance.
  const [isStuck, setStuck] = useState(true)
  // The listener reads the latest threshold from here, so a new value needs no rebind.
  const limit = useRef(threshold)
  const bound = useRef<Binding>(UNBOUND)

  // Watch whichever element `ref` holds now. The container can mount after the
  // hook or be replaced (a `key` change); a new one starts pinned, like a fresh mount.
  const bind = useCallback((): T | null => {
    const el = ref.current
    if (el === bound.current.el) return el
    bound.current.off()
    bound.current = UNBOUND
    if (!el) return null
    const onScroll = () => {
      // At least 1px, so `threshold: 0` and a fractional scrollTop at browser zoom still count as the bottom.
      stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < Math.max(limit.current, 1)
      setStuck(stick.current)
    }
    el.addEventListener('scroll', onScroll)
    bound.current = { el, off: () => el.removeEventListener('scroll', onScroll) }
    stick.current = true
    setStuck(true)
    return el
  }, [])

  // No deps: after every commit, pick up a container that mounted or changed.
  // When nothing changed this is one identity check.
  useEffect(() => {
    limit.current = threshold
    bind()
  })

  useEffect(
    () => () => {
      bound.current.off()
      bound.current = UNBOUND
    },
    [],
  )

  const follow = useCallback(
    (force?: boolean) => {
      // A host's useLayoutEffect can call this before the effect above has seen a new container.
      const el = bind()
      if (!el) return
      if (force === true) {
        stick.current = true
        setStuck(true)
      }
      if (stick.current) el.scrollTop = el.scrollHeight
    },
    [bind, setStuck],
  )

  // A change in one of the host's content deps is a new reason to follow. It is
  // still a plain follow(), so a reader who scrolled up is left alone.
  const seenDeps = useRef<readonly unknown[] | undefined>(undefined)
  useIsoLayoutEffect(() => {
    const previous = seenDeps.current
    seenDeps.current = deps
    if (!deps) return
    if (
      previous &&
      previous.length === deps.length &&
      previous.every((value, index) => Object.is(value, deps[index]))
    ) return
    follow()
  })

  return { ref, follow, isStuck }
}
