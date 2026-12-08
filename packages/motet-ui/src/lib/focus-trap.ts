'use client'

import { type RefObject, useEffect } from 'react'
import { isTopLayer, pushLayer } from './layer-stack'

const TABBABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [contenteditable]:not([contenteditable="false"]), [tabindex]'

function getTabbables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.tabIndex >= 0 && !el.hasAttribute('inert') && !el.closest('[hidden]'),
  )
}

/**
 * Traps Tab / Shift+Tab inside `containerRef` while `active`.
 *
 * On activation focus moves into the container (first tabbable, else the
 * container itself); on deactivation or unmount the previously focused element
 * gets focus back if it is still in the document. Nested traps are ordered by
 * activation: only the top-most one handles Tab.
 *
 * `returnFocusRef`, when it holds an element, replaces `document.activeElement`
 * as the return target: React applies `autoFocus` before effects run, so a
 * caller that wants the trigger back must capture it during render.
 */
export function useFocusTrap(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  returnFocusRef?: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    const container = containerRef.current
    if (!active || !container) return

    const layer = {}
    const unregister = pushLayer('focus', layer)
    const captured = returnFocusRef?.current ?? null
    const previous =
      captured ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)

    if (!container.contains(document.activeElement)) {
      const [first] = getTabbables(container)
      if (first) {
        first.focus()
      } else {
        if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1')
        container.focus()
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented || !isTopLayer('focus', layer)) return
      const tabbables = getTabbables(container)
      if (tabbables.length === 0) {
        event.preventDefault()
        return
      }
      const first = tabbables[0]!
      const last = tabbables[tabbables.length - 1]!
      const current = document.activeElement
      const inside = current instanceof Node && container.contains(current)

      if (event.shiftKey) {
        if (!inside || current === first || current === container) {
          event.preventDefault()
          last.focus()
        }
      } else if (!inside || current === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      unregister()
      if (previous?.isConnected) previous.focus()
    }
  }, [active, containerRef, returnFocusRef])
}
