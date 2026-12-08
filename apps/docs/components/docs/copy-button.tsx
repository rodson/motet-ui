'use client'

import { Check, Copy, X } from 'lucide-react'
import { cn } from 'motet-ui'
import { useEffect, useRef, useState } from 'react'
import { useDocsStrings } from './strings'

/**
 * Copies `text`, with or without the async Clipboard API.
 *
 * `navigator.clipboard` is missing in insecure contexts (plain http, some
 * embedded webviews) and can reject on permissions. Then the text goes into an
 * off-screen textarea, is selected and copied with `execCommand('copy')`,
 * which still works there. Focus goes back to where it was.
 *
 * Resolves `true` when either path copied.
 */
export async function copyText(text: string): Promise<boolean> {
  const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
  if (clipboard?.writeText) {
    try {
      await clipboard.writeText(text)
      return true
    } catch {
      // Permission denied or not focused: try the fallback.
    }
  }
  return copyWithSelection(text)
}

function copyWithSelection(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
  const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.setAttribute('aria-hidden', 'true')
  // Off screen but focusable; `display: none` cannot be selected.
  area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none'
  document.body.appendChild(area)
  try {
    area.focus()
    area.select()
    area.setSelectionRange(0, text.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
    previous?.focus()
  }
}

type CopyState = 'idle' | 'copied' | 'failed'

export interface CopyButtonProps {
  /** The exact text to put on the clipboard. */
  value: string
  className?: string
}

/**
 * An icon button that copies `value`. The result is announced through its own
 * live region ("Copied" / "Copy failed") and shown on the icon for 1.8 s.
 */
export function CopyButton({ value, className }: CopyButtonProps) {
  const t = useDocsStrings()
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const onClick = async () => {
    const ok = await copyText(value)
    setState(ok ? 'copied' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 1800)
  }

  const Icon = state === 'copied' ? Check : state === 'failed' ? X : Copy

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <button
        type="button"
        onClick={onClick}
        aria-label={t.copy}
        title={state === 'failed' ? t.copyFailed : t.copy}
        className="inline-flex size-7 items-center justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
      >
        <Icon className="size-3.5" aria-hidden="true" />
      </button>
      <span role="status" className="sr-only">
        {state === 'copied' ? t.copied : state === 'failed' ? t.copyFailed : ''}
      </span>
    </span>
  )
}
