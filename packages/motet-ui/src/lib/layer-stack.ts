/*
 * Ordered stack of active overlay layers (modal over drawer, palette over
 * modal, ...). Key handlers consult it so only the top-most layer reacts.
 * Module-level state only; no DOM access.
 */
const stack: object[] = []

/** Registers `layer` as the top-most layer. Returns the unregister function. */
export function pushLayer(layer: object): () => void {
  stack.push(layer)
  return () => {
    const index = stack.lastIndexOf(layer)
    if (index !== -1) stack.splice(index, 1)
  }
}

export function isTopLayer(layer: object): boolean {
  return stack[stack.length - 1] === layer
}
