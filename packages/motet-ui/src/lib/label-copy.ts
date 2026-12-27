/**
 * One picker for the per-component `labels` maps. A host override wins per key;
 * anything else falls back to that component's short built-in copy. Only a
 * missing override falls back: an explicitly empty string stays the host's
 * choice, matching the old `labels?.[key] ?? defaults[key]` helpers.
 *
 * Returns a string so both rendered words and `aria-label`s stay text.
 */
export type LabelCopy<K extends string> = (key: K) => string

export function labelCopy<T extends object>(
  labels: T | undefined,
  defaults: { [K in keyof T]: string },
): LabelCopy<Extract<keyof T, string>> {
  return (key) => {
    const override = labels?.[key]
    return typeof override === 'string' ? override : defaults[key]
  }
}
