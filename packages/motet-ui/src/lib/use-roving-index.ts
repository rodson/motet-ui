'use client'

import { type KeyboardEvent, useCallback, useEffect, useRef } from 'react'

export interface UseRovingIndexOptions {
  count: number
  activeIndex: number
  onActiveIndexChange: (index: number) => void
}

export interface RovingItemProps {
  ref: (element: HTMLElement | null) => void
  tabIndex: 0 | -1
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
  onFocus: () => void
}

/**
 * Roving tabindex: only the active item is tabbable. Arrow keys move (and
 * wrap), Home / End jump to the ends, and focusing an item makes it active.
 * Spread `getItemProps(i)` on each item; it includes the `ref`.
 */
export function useRovingIndex({ count, activeIndex, onActiveIndexChange }: UseRovingIndexOptions): {
  getItemProps: (index: number) => RovingItemProps
} {
  const elements = useRef(new Map<number, HTMLElement>())
  const latest = useRef({ count, activeIndex, onActiveIndexChange })
  useEffect(() => {
    latest.current = { count, activeIndex, onActiveIndexChange }
  })

  const moveTo = useCallback((index: number) => {
    const element = elements.current.get(index)
    if (element) element.focus() // its onFocus reports the change
    else latest.current.onActiveIndexChange(index)
  }, [])

  const getItemProps = useCallback(
    (index: number): RovingItemProps => ({
      ref: (element) => {
        if (element) elements.current.set(index, element)
        else elements.current.delete(index)
      },
      tabIndex: index === activeIndex ? 0 : -1,
      onFocus: () => {
        if (index !== latest.current.activeIndex) latest.current.onActiveIndexChange(index)
      },
      onKeyDown: (event) => {
        if (event.defaultPrevented) return
        const { count: total } = latest.current
        if (total <= 0) return
        let next: number
        switch (event.key) {
          case 'ArrowRight':
          case 'ArrowDown':
            next = (index + 1) % total
            break
          case 'ArrowLeft':
          case 'ArrowUp':
            next = (index - 1 + total) % total
            break
          case 'Home':
            next = 0
            break
          case 'End':
            next = total - 1
            break
          default:
            return
        }
        event.preventDefault()
        moveTo(next)
      },
    }),
    [activeIndex, moveTo],
  )

  return { getItemProps }
}
