'use client'

import { Moon, Sun } from 'lucide-react'
import { cn } from 'motet-ui'
import { useState, type ReactNode } from 'react'
import { MotetSurface } from '@/components/motet-surface'
import { useMotetTheme, type MotetTheme } from '@/components/theme'
import { useDocsStrings } from './strings'

export interface PreviewProps {
  children: ReactNode
  /**
   * Pins this preview to one theme. By default a preview follows the site
   * theme until the reader picks one with its toggle.
   */
  theme?: MotetTheme
  /** A short label for the header, such as a variant name. Defaults to "Preview". */
  title?: string
  /**
   * Layout of the stage the children sit in (`flex-col items-stretch`, a max
   * width…). Padding, minimum height and background come from the frame, so
   * previews do not each invent their own.
   */
  className?: string
}

/**
 * A live example on a docs page: docs chrome around a Motet surface.
 *
 * The header (label and theme toggle) is the site's own chrome; only the stage
 * below it is a `.motet` root. All previews on a page share the site theme
 * until one is pinned, by the `theme` prop or by the reader's toggle.
 */
export function Preview({ children, theme: pinned, title, className }: PreviewProps) {
  const t = useDocsStrings()
  const { theme: site } = useMotetTheme()
  const [chosen, setChosen] = useState<MotetTheme | undefined>(pinned)
  const theme = chosen ?? site

  return (
    <figure className="not-prose my-6 overflow-hidden rounded-xl border border-fd-border bg-fd-card">
      <div className="flex h-10 items-center justify-between gap-3 border-b border-fd-border ps-3.5 pe-1.5">
        <span className="truncate font-mono text-[11px] uppercase tracking-[0.12em] text-fd-muted-foreground">
          {title ?? t.preview}
        </span>
        <ThemeToggle label={t.previewTheme} value={theme} onChange={setChosen} />
      </div>
      <MotetSurface
        theme={chosen}
        className="[background-image:radial-gradient(var(--mt-dot-grid)_1px,transparent_1px)] [background-size:18px_18px]"
      >
        <div
          className={cn(
            'flex min-h-44 flex-wrap items-center justify-center gap-4 px-5 py-8 sm:px-10 sm:py-10',
            className,
          )}
        >
          {children}
        </div>
      </MotetSurface>
    </figure>
  )
}

const THEMES: { value: MotetTheme; label: string; Icon: typeof Moon }[] = [
  { value: 'obsidian', label: 'Obsidian', Icon: Moon },
  { value: 'paper', label: 'Paper', Icon: Sun },
]

function ThemeToggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: MotetTheme
  onChange: (theme: MotetTheme) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center gap-0.5 rounded-lg border border-fd-border bg-fd-background p-0.5"
    >
      {THEMES.map(({ value: option, label: name, Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          aria-label={name}
          title={name}
          onClick={() => onChange(option)}
          className={cn(
            'inline-flex size-6 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring',
            value === option
              ? 'bg-fd-secondary text-fd-foreground'
              : 'text-fd-muted-foreground hover:text-fd-foreground',
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
