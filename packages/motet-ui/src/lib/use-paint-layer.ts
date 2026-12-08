'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { pushPaintLayer } from './layer-stack'

/** `useLayoutEffect` warns on the server in React 18; it is a no-op there anyway. */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/** The z-index for an overlay that opens while `active`. Undefined until mounted. */
export function usePaintLayer(active: boolean): number | undefined {
  const [zIndex, setZIndex] = useState<number | undefined>(undefined)
  useIsoLayoutEffect(() => {
    if (!active) {
      setZIndex(undefined)
      return
    }
    const layer = pushPaintLayer()
    setZIndex(layer.zIndex)
    return () => {
      layer.release()
      setZIndex(undefined)
    }
  }, [active])
  return zIndex
}
