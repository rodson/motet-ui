'use client'

import { ArrowUpRight, ChevronDown, Globe } from 'lucide-react'
import {
  forwardRef,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
} from 'react'
import { cn } from '../../lib/utils'

export interface CitationSource {
  id: string
  title: string
  url: string
  domain?: string
  snippet?: string
}

/** Display domain: the explicit `domain`, else the URL hostname without `www.`. */
export function getCitationDomain(source: Pick<CitationSource, 'url' | 'domain'>): string {
  if (source.domain) return source.domain
  try {
    return new URL(source.url).hostname.replace(/^www\./, '')
  } catch {
    return source.url
  }
}

// Model output can carry arbitrary URLs; never let a script-bearing scheme reach href.
const safeHref = (url: string) => (/^\s*(javascript|data|vbscript):/i.test(url) ? undefined : url)

export interface InlineCitationProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  index: number
  /** Replaces the number shown in the chip. */
  label?: string
}

export const InlineCitation = forwardRef<HTMLButtonElement, InlineCitationProps>(
  function InlineCitation({ index, label, type = 'button', className, ...props }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={`Source ${index}`}
        className={cn(
          'mx-0.5 inline-flex items-center gap-1 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-subtle)] px-1.5 py-0.2 align-baseline font-mono text-[10.5px] font-medium text-[var(--mt-text-secondary)] hover:bg-[var(--mt-accent-solid)] hover:text-[var(--mt-accent-solid-fg)] hover:border-transparent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
          className,
        )}
        {...props}
      >
        <span>{label ?? index}</span>
      </button>
    )
  },
)

export interface SourceCitationsProps extends HTMLAttributes<HTMLDivElement> {
  sources: CitationSource[]
  defaultExpanded?: boolean
}

export const SourceCitations = forwardRef<HTMLDivElement, SourceCitationsProps>(
  function SourceCitations({ sources, defaultExpanded = false, className, ...props }, ref) {
    const [expanded, setExpanded] = useState(defaultExpanded)
    const listId = useId()

    return (
      <div ref={ref} className={cn('flex flex-col gap-2', className)} {...props}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--mt-text-secondary)] hover:text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          >
            <span className="flex -space-x-1.5" aria-hidden="true">
              {sources.slice(0, 3).map((src) => (
                <span
                  key={src.id}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[var(--mt-bg-surface)] bg-[var(--mt-bg-subtle)] font-mono text-[9px] font-semibold uppercase text-[var(--mt-text-primary)]"
                >
                  {getCitationDomain(src)[0]}
                </span>
              ))}
            </span>
            <span>
              {sources.length} {sources.length === 1 ? 'source' : 'sources'}
            </span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 text-[var(--mt-text-tertiary)] transition-transform duration-150',
                expanded && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>

          {!expanded &&
            sources.slice(0, 3).map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => setExpanded(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--mt-text-secondary)] hover:border-[var(--mt-border-strong)] hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
              >
                <Globe className="h-3 w-3 text-[var(--mt-text-tertiary)]" aria-hidden="true" />
                <span className="max-w-[120px] truncate">{getCitationDomain(src)}</span>
              </button>
            ))}
        </div>

        {expanded && (
          <div id={listId} className="grid gap-2 sm:grid-cols-2 motet-animate-fade-in">
            {sources.map((src, index) => (
              <a
                key={src.id}
                href={safeHref(src.url)}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex flex-col justify-between gap-1.5 rounded-xl border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-surface)] p-3 hover:border-[var(--mt-border-strong)] hover:bg-[var(--mt-bg-elevated)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--mt-bg-subtle)] font-mono text-[9px] font-semibold text-[var(--mt-text-primary)]"
                    >
                      {index + 1}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--mt-text-tertiary)] truncate">
                      {getCitationDomain(src)}
                    </span>
                  </div>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-[var(--mt-text-tertiary)] group-hover:text-[var(--mt-text-primary)] transition-colors shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs font-medium text-[var(--mt-text-primary)] line-clamp-1">
                  {src.title}
                </p>
                {src.snippet && (
                  <p className="text-[11px] leading-relaxed text-[var(--mt-text-tertiary)] line-clamp-2">
                    {src.snippet}
                  </p>
                )}
              </a>
            ))}
          </div>
        )}
      </div>
    )
  },
)
