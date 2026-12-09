'use client'

import {
  type Placement,
  autoUpdate,
  computePosition,
  flip,
  offset as offsetMiddleware,
  shift,
} from '@floating-ui/react-dom'
import { type CSSProperties, type RefObject, useEffect, useMemo, useRef, useState } from 'react'

export interface UsePositionOptions {
  placement?: Placement
  /** Distance in px between reference and floating element. */
  offset?: number
}

/**
 * Positions `floatingRef` against `ref` with `computePosition` + `autoUpdate`.
 *
 * Uses `position: absolute` with a transform, which escapes `overflow` on
 * ancestors when the floating element is portalled (see `MotetPortal`). Refs
 * are checked after every render, so the floating element may mount later
 * than the hook.
 */
export function usePosition(
  ref: RefObject<HTMLElement | null>,
  floatingRef: RefObject<HTMLElement | null>,
  { placement = 'bottom', offset = 4 }: UsePositionOptions = {},
): { floatingStyles: CSSProperties } {
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const setup = useRef<{
    reference: HTMLElement
    floating: HTMLElement
    placement: Placement
    offset: number
    cleanup: () => void
  } | null>(null)

  useEffect(() => {
    const reference = ref.current
    const floating = floatingRef.current
    const current = setup.current
    if (
      current &&
      current.reference === reference &&
      current.floating === floating &&
      current.placement === placement &&
      current.offset === offset
    ) {
      return
    }
    current?.cleanup()
    setup.current = null
    if (!reference || !floating) return

    let cancelled = false
    const update = () => {
      void computePosition(reference, floating, {
        placement,
        strategy: 'absolute',
        middleware: [offsetMiddleware(offset), flip(), shift({ padding: 8 })],
      }).then(({ x, y }) => {
        if (cancelled) return
        setCoords((prev) => (prev.x === x && prev.y === y ? prev : { x, y }))
      })
    }
    const stop = autoUpdate(reference, floating, update)
    setup.current = {
      reference,
      floating,
      placement,
      offset,
      cleanup: () => {
        cancelled = true
        stop()
      },
    }
  })

  useEffect(
    () => () => {
      setup.current?.cleanup()
      setup.current = null // so a Strict Mode remount sets up again
    },
    [],
  )

  const floatingStyles = useMemo<CSSProperties>(
    () => ({
      position: 'absolute',
      left: 0,
      top: 0,
      transform: `translate(${Math.round(coords.x)}px, ${Math.round(coords.y)}px)`,
    }),
    [coords.x, coords.y],
  )

  return { floatingStyles }
}
