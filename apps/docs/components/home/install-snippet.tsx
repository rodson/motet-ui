'use client'

import { Check, Copy } from 'lucide-react'
import { cn } from 'motet-ui'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { NPM_INSTALL, SHADCN_INSTALL, type HomeCopy } from '@/lib/home-copy'

type Tab = 'npm' | 'shadcn'
const TABS: Tab[] = ['npm', 'shadcn']
const COMMANDS: Record<Tab, string> = { npm: NPM_INSTALL, shadcn: SHADCN_INSTALL }

/** The hero's install command: npm or shadcn, with a copy button. */
export function InstallSnippet({ copy, className }: { copy: HomeCopy['install']; className?: string }) {
  const [tab, setTab] = useState<Tab>('npm')
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ npm: null, shadcn: null })
  const id = useId()
  const command = COMMANDS[tab]

  useEffect(() => () => clearTimeout(timer.current), [])

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard blocked (permissions, insecure context): the command stays selectable.
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    const i = TABS.indexOf(tab)
    const next =
      e.key === 'Home'
        ? TABS[0]
        : e.key === 'End'
          ? TABS[TABS.length - 1]
          : TABS[(i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length]
    setTab(next)
    setCopied(false)
    tabRefs.current[next]?.focus()
  }

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-fd-border bg-fd-card text-left shadow-sm sm:h-12 sm:flex-row sm:items-center',
        className,
      )}
    >
      <div
        role="tablist"
        aria-label={copy.label}
        className="flex shrink-0 items-center gap-0.5 border-b border-fd-border px-1.5 py-1.5 sm:border-b-0 sm:border-r"
      >
        {TABS.map((t) => (
          <button
            key={t}
            ref={(el) => {
              tabRefs.current[t] = el
            }}
            id={`${id}-${t}`}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-controls={`${id}-panel`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => {
              setTab(t)
              setCopied(false)
            }}
            onKeyDown={onKeyDown}
            className={cn(
              'rounded-lg px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring',
              tab === t
                ? 'bg-fd-secondary text-fd-foreground'
                : 'text-fd-muted-foreground hover:text-fd-foreground',
            )}
          >
            {copy[t]}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 items-center">
        <div
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-${tab}`}
          tabIndex={0}
          className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap px-4 py-3 font-mono text-[13px] [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring"
        >
          <span className="select-none text-fd-muted-foreground" aria-hidden="true">
            ${' '}
          </span>
          <code>{command}</code>
        </div>
        <button
          type="button"
          onClick={onCopy}
          className="mr-1.5 inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span aria-live="polite">{copied ? copy.copied : copy.copy}</span>
        </button>
      </div>
    </div>
  )
}
