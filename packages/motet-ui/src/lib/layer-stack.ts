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
