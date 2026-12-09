'use client'

import { useTheme } from 'next-themes'
import { useCallback, useSyncExternalStore } from 'react'

export type MotetTheme = 'obsidian' | 'paper'

/** The site theme as `next-themes` resolves it, as a Motet theme. Obsidian unless explicitly light. */
export function toMotetTheme(resolved: string | undefined): MotetTheme {
  return resolved === 'light' ? 'paper' : 'obsidian'
}

const subscribeNever = () => () => {}

/** `false` while hydrating static HTML, `true` for every render after that. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  )
}

/**
 * The docs theme: one state, owned by `next-themes` (Fumadocs' RootProvider),
 * read as Obsidian / Paper. Fumadocs' own theme switch and the home page toggle
 * both write it.
 *
 * Static HTML is built without a reader, so it is Obsidian. next-themes reads
 * the stored theme during the hydration render itself, and React does not
 * patch attribute mismatches, so a Paper reader would keep Obsidian's markup
 * (a toggle showing the wrong option). The hook therefore reports Obsidian
 * until hydration is done, then the real theme; every consumer inherits that.
 */
export function useMotetTheme(): {
  theme: MotetTheme
  setTheme: (theme: MotetTheme) => void
  toggle: () => void
} {
  const { resolvedTheme, setTheme: setSiteTheme } = useTheme()
  const hydrated = useHydrated()
  const theme = hydrated ? toMotetTheme(resolvedTheme) : 'obsidian'
  const setTheme = useCallback(
    (next: MotetTheme) => setSiteTheme(next === 'paper' ? 'light' : 'dark'),
    [setSiteTheme],
  )
  const toggle = useCallback(
    () => setTheme(theme === 'paper' ? 'obsidian' : 'paper'),
    [setTheme, theme],
  )
  return { theme, setTheme, toggle }
}
