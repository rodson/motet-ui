'use client'

import { useTheme } from 'next-themes'
import { useCallback } from 'react'

export type MotetTheme = 'obsidian' | 'paper'

/** The site theme as `next-themes` resolves it, as a Motet theme. Obsidian unless explicitly light. */
export function toMotetTheme(resolved: string | undefined): MotetTheme {
  return resolved === 'light' ? 'paper' : 'obsidian'
}

/**
 * The docs theme: one state, owned by `next-themes` (Fumadocs' RootProvider),
 * read as Obsidian / Paper. Fumadocs' own theme switch and the home page toggle
 * both write it.
 */
export function useMotetTheme(): {
  theme: MotetTheme
  setTheme: (theme: MotetTheme) => void
  toggle: () => void
} {
  const { resolvedTheme, setTheme: setSiteTheme } = useTheme()
  const theme = toMotetTheme(resolvedTheme)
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
