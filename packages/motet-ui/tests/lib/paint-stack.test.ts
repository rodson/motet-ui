import { describe, expect, it } from 'vitest'
import { PAINT_BASE, PAINT_STEP, PAINT_TOP, pushPaintLayer } from '../../src/lib/layer-stack'

describe('pushPaintLayer', () => {
  it('assigns monotonic z-indexes starting at PAINT_BASE', () => {
    const a = pushPaintLayer()
    const b = pushPaintLayer()
    const c = pushPaintLayer()
    expect([a.zIndex, b.zIndex, c.zIndex]).toEqual([
      PAINT_BASE,
      PAINT_BASE + PAINT_STEP,
      PAINT_BASE + 2 * PAINT_STEP,
    ])
    a.release()
    b.release()
    c.release()
  })

  it('does not renumber layers when a middle one is released', () => {
    const a = pushPaintLayer()
    const b = pushPaintLayer()
    const c = pushPaintLayer()
    b.release()
    expect(a.zIndex).toBe(PAINT_BASE)
    expect(c.zIndex).toBe(PAINT_BASE + 2 * PAINT_STEP)
    const d = pushPaintLayer()
    expect(d.zIndex).toBeGreaterThan(c.zIndex)
    a.release()
    c.release()
    d.release()
  })

  it('starts at PAINT_BASE again once every layer is released', () => {
    const a = pushPaintLayer()
    const b = pushPaintLayer()
    a.release()
    b.release()
    const c = pushPaintLayer()
    expect(c.zIndex).toBe(PAINT_BASE)
    c.release()
  })

  it('treats a second release as a no-op', () => {
    const a = pushPaintLayer()
    const b = pushPaintLayer()
    a.release()
    a.release()
    const c = pushPaintLayer()
    expect(c.zIndex).toBeGreaterThan(b.zIndex)
    b.release()
    c.release()
    const fresh = pushPaintLayer()
    expect(fresh.zIndex).toBe(PAINT_BASE)
    fresh.release()
  })

  it('ignores a stale release after the stack emptied and the number was reused', () => {
    const a = pushPaintLayer()
    a.release()
    const b = pushPaintLayer()
    expect(b.zIndex).toBe(PAINT_BASE)
    a.release()
    const c = pushPaintLayer()
    expect(c.zIndex).toBe(PAINT_BASE + PAINT_STEP)
    b.release()
    c.release()
  })

  it('keeps PAINT_TOP above anything the stack hands out in practice', () => {
    expect(PAINT_TOP).toBeGreaterThan(PAINT_BASE + 50 * PAINT_STEP)
  })
})
