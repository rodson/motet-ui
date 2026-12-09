'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseControllableStateOptions<T> {
  /** Controlled value. When not `undefined`, the hook is controlled. */
  value?: T
  /** Initial value for the uncontrolled case. */
  defaultValue: T
  /** Called with the next value on every change, controlled or not. */
  onChange?: (next: T) => void
}

/**
 * State that works both controlled and uncontrolled.
 *
 * `value !== undefined` means controlled: the hook never stores the value, it
 * only reports changes through `onChange`. Otherwise it keeps internal state
 * seeded from `defaultValue`.
 *
 * The returned setter keeps its identity for the component's lifetime, so it is
 * safe to hand to children or memoised handlers.
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: UseControllableStateOptions<T>): [T, (next: T) => void] {
  const [internalValue, setInternalValue] = useState<T>(defaultValue)
  const current = value !== undefined ? value : internalValue

  // The setter reads from here instead of closing over render state, which is
  // what keeps it stable; the effect keeps the latest values available.
  const latest = useRef({ onChange, isControlled: value !== undefined })
  useEffect(() => {
    latest.current = { onChange, isControlled: value !== undefined }
  })

  const setValue = useCallback((next: T) => {
    if (!latest.current.isControlled) setInternalValue(next)
    latest.current.onChange?.(next)
  }, [])

  return [current, setValue]
}
