'use client'

import { useLayoutEffect, useState } from 'react'
import { pushPaintLayer } from './layer-stack'

/** The z-index for an overlay that opens while `active`. Undefined until mounted. */
export function usePaintLayer(active: boolean): number | undefined {
  const [zIndex, setZIndex] = useState<number | undefined>(undefined)
  useLayoutEffect(() => {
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
