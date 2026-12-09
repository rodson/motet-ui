import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface MotetProviderProps extends HTMLAttributes<HTMLDivElement> {
  theme?: 'obsidian' | 'paper'
}

/** Scope root: applies Motet styles and the theme. SSR-safe, no effects. */
export function MotetProvider({
  theme = 'obsidian',
  className,
  children,
  ...divProps
}: MotetProviderProps) {
  return (
    <div {...divProps} className={cn('motet', className)} data-mt-theme={theme}>
      {children}
    </div>
  )
}
