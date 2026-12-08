'use client'

import { cn } from 'motet-ui'
import { useSyncExternalStore, type HTMLAttributes } from 'react'
import { useMotetTheme, type MotetTheme } from './theme'

export interface MotetSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  /** Pins the surface to one theme. By default it follows the site theme. */
  theme?: MotetTheme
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
 * A Motet root inside the docs: `.motet` plus `data-mt-theme`.
 *
 * Motet's styles apply only under `.motet`, so every live demo and preview
 * frame sits in one of these; the docs chrome never does. The theme follows
 * the site's Obsidian / Paper switch unless `theme` pins it.
 *
 * Static HTML is rendered as Obsidian. For a Paper reader the inline script in
 * the root layout (`lib/theme-sync.ts`) re-themes `[data-mt-follow]` surfaces
 * before first paint, so the first client render keeps the server's value
 * (no hydration mismatch to patch) and the real theme follows right after.
 */
export function MotetSurface({ theme: pinned, className, ...props }: MotetSurfaceProps) {
  const { theme: site } = useMotetTheme()
  const hydrated = useHydrated()
  const theme = pinned ?? (hydrated ? site : 'obsidian')

  return (
    <div
      {...props}
      className={cn('motet', className)}
      data-mt-theme={theme}
      data-mt-follow={pinned ? undefined : ''}
      suppressHydrationWarning
    />
  )
}
