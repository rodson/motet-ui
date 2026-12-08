import { ArrowUpRight, Code2, Compass, Layers, Sparkles } from 'lucide-react'
import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface PromptStarter {
  id: string
  title: string
  prompt: string
  tag?: string
  icon?: 'code' | 'research' | 'design' | 'compare'
}

/** Neutral example data; replace with your own starters. */
export const DEFAULT_STARTERS: PromptStarter[] = [
  {
    id: 'review',
    title: 'Review a chat interface',
    prompt:
      'Review the layout of a chat interface and suggest improvements to the composer, message spacing and empty state.',
    tag: 'Design',
    icon: 'design',
  },
  {
    id: 'hook',
    title: 'Build a streaming hook',
    prompt:
      'Write a TypeScript React hook that separates reasoning deltas from answer tokens and supports cancellation with AbortController.',
    tag: 'Engineering',
    icon: 'code',
  },
  {
    id: 'research',
    title: 'Summarize recent research',
    prompt:
      'Search the web and summarize recent research on retrieval-augmented generation, citing each source.',
    tag: 'Research',
    icon: 'research',
  },
  {
    id: 'onboarding',
    title: 'Plan an onboarding flow',
    prompt:
      'Outline a minimal onboarding flow for an AI assistant that helps new users find its main features within a few seconds.',
    tag: 'Product',
    icon: 'compare',
  },
]

function StarterIcon({ kind }: { kind: PromptStarter['icon'] }) {
  const cls = 'h-4 w-4'
  switch (kind) {
    case 'code':
      return <Code2 className={cls} aria-hidden="true" />
    case 'research':
      return <Compass className={cls} aria-hidden="true" />
    case 'design':
      return <Layers className={cls} aria-hidden="true" />
    default:
      return <Sparkles className={cls} aria-hidden="true" />
  }
}

export interface PromptStarterGridProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'> {
  starters?: PromptStarter[]
  onSelect: (starter: PromptStarter) => void
  variant?: 'cards' | 'pills'
}

export const PromptStarterGrid = forwardRef<HTMLDivElement, PromptStarterGridProps>(
  function PromptStarterGrid(
    { starters = DEFAULT_STARTERS, onSelect, variant = 'cards', className, ...props },
    ref,
  ) {
    if (variant === 'pills') {
      return (
        <div
          ref={ref}
          className={cn('flex flex-wrap items-center justify-center gap-2', className)}
          {...props}
        >
          {starters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--mt-text-secondary)] hover:text-[var(--mt-text-primary)] hover:border-[var(--mt-border-strong)] hover:bg-[var(--mt-bg-hover)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
            >
              <StarterIcon kind={item.icon} />
              <span>{item.title}</span>
            </button>
          ))}
        </div>
      )
    }

    return (
      <div ref={ref} className={cn('grid gap-2.5 sm:grid-cols-2 w-full', className)} {...props}>
        {starters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="group flex flex-col justify-between gap-2.5 rounded-2xl border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-surface)] p-4 text-left transition-all duration-150 cursor-pointer hover:border-[var(--mt-border-strong)] hover:bg-[var(--mt-bg-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--mt-text-tertiary)]">
                <StarterIcon kind={item.icon} />
                {item.tag && <span>{item.tag}</span>}
              </span>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-[var(--mt-text-muted)] group-hover:text-[var(--mt-text-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                aria-hidden="true"
              />
            </div>
            <div>
              <div className="text-[13.5px] font-medium text-[var(--mt-text-primary)]">
                {item.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--mt-text-tertiary)] line-clamp-2">
                {item.prompt}
              </p>
            </div>
          </button>
        ))}
      </div>
    )
  },
)
