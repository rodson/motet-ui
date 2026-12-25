'use client'

import type { HTMLAttributes } from 'react'
import { DEFAULT_MOTET_LABELS, MotetLabelsContext } from '../../lib/motet-labels'
import type { MotetLabels } from '../../lib/motet-labels'
import { cn } from '../../lib/utils'

export interface MotetProviderProps extends HTMLAttributes<HTMLDivElement> {
  theme?: 'obsidian' | 'paper'
  /** Overrides built-in English labels for components in this subtree. */
  labels?: MotetLabels
}

/** Scope root: applies Motet styles and the theme. SSR-safe, no effects. */
export function MotetProvider({
  theme = 'obsidian',
  className,
  children,
  labels,
  ...divProps
}: MotetProviderProps) {
  return (
    <div {...divProps} className={cn('motet', className)} data-mt-theme={theme}>
      <MotetLabelsContext.Provider value={labels ?? DEFAULT_MOTET_LABELS}>
        {children}
      </MotetLabelsContext.Provider>
    </div>
  )
}
