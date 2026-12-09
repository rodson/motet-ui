/*
 * Ordered stacks of active overlay layers (modal over drawer, palette over
 * modal, ...), one stack per kind of key handling. An overlay typically calls
 * both `useEscape` and `useFocusTrap`; each hook registers under its own kind
 * and compares only against layers of that kind, so call order within a
 * component does not matter. Module-level state only; no DOM access.
 */
export type LayerKind = 'escape' | 'focus'

const stacks: Record<LayerKind, object[]> = { escape: [], focus: [] }

/** Registers `layer` as the top-most layer of `kind`. Returns the unregister function. */
export function pushLayer(kind: LayerKind, layer: object): () => void {
  const stack = stacks[kind]
  stack.push(layer)
  return () => {
    const index = stack.lastIndexOf(layer)
    if (index !== -1) stack.splice(index, 1)
  }
}

export function isTopLayer(kind: LayerKind, layer: object): boolean {
  const stack = stacks[kind]
  return stack[stack.length - 1] === layer
}

export const PAINT_BASE = 50
export const PAINT_STEP = 10
/** Toasts sit above every overlay, whatever opened last. */
export const PAINT_TOP = 1000

/** A slot in the paint stack: `zIndex` is fixed for the life of the layer. */
export interface PaintLayer {
  zIndex: number
  release: () => void
}

const paintStack: object[] = []
let nextPaint = PAINT_BASE

/** Assigns the next z-index (50, 60, 70, ...). Release when the layer closes. */
export function pushPaintLayer(): PaintLayer {
  const zIndex = nextPaint
  nextPaint += PAINT_STEP
  const token = {}
  paintStack.push(token)
  return {
    zIndex,
    release() {
      const index = paintStack.indexOf(token)
      if (index === -1) return
      paintStack.splice(index, 1)
      if (paintStack.length === 0) nextPaint = PAINT_BASE
    },
  }
}
