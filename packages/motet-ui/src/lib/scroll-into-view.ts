/**
 * Scrolls the element with `id` just far enough to be visible. Lives in a `.ts`
 * file because Tailwind scans `.tsx` only: the `block` option name here would
 * otherwise be read as the `block` display utility.
 *
 * Call from effects or handlers only; it touches `document`.
 */
export function scrollOptionIntoView(id: string): void {
  document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' })
}
