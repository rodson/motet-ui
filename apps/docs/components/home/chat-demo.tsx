'use client'

import { Check, Moon, RotateCcw, Sun } from 'lucide-react'
import {
  Button,
  ChatMessage,
  InlineCitation,
  ModelSelector,
  MotetMark,
  PromptComposer,
  SegmentedControl,
  cn,
  type AIModelOption,
  type ChatMessagePart,
  type CitationSource,
  type ComposerModes,
} from 'motet-ui'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { MotetSurface } from '@/components/motet-surface'
import { useMotetTheme, type MotetTheme } from '@/components/theme'
import {
  DEMO_PHASES,
  useSimulatedTurn,
  type DemoPhase,
  type DemoScript,
  type SimulatedTurn,
} from '@/lib/demo'
import { getHomeCopy } from '@/lib/home-copy'

type TextPart = Extract<ChatMessagePart, { type: 'text' }>

const NO_SOURCES: CitationSource[] = []

/** Neutral example models for the host-owned picker in the composer's toolbar. */
const DEMO_MODELS: AIModelOption[] = [
  { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro' },
  { id: 'atlas', name: 'Atlas' },
  { id: 'fast', name: 'Fast' },
]

/** Turns `[n]` markers into inline citation chips for `sources[n - 1]`. */
function renderCited(text: string, sources: CitationSource[]): ReactNode[] {
  const out: ReactNode[] = []
  const marker = /\[(\d+)\]/g
  let last = 0
  for (let match = marker.exec(text); match; match = marker.exec(text)) {
    const n = Number(match[1])
    const source = sources[n - 1]
    if (!source) continue
    if (match.index > last) out.push(text.slice(last, match.index))
    out.push(
      <InlineCitation
        key={match.index}
        index={n}
        title={source.title}
        onClick={() => window.open(source.url, '_blank', 'noopener,noreferrer')}
      />,
    )
    last = marker.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export interface ChatDemoViewProps {
  turn: SimulatedTurn
  lang: string
  /** Plays the turn again. Defaults to `turn.reset`. */
  onReplay?: () => void
  className?: string
}

/** The home page's chat window: a Motet surface showing the turn as it plays. */
export function ChatDemoView({ turn, lang, onReplay = turn.reset, className }: ChatDemoViewProps) {
  const copy = getHomeCopy(lang).demo
  const { theme, setTheme } = useMotetTheme()
  const [draft, setDraft] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ deepSearch: false, think: true, web: true })

  const sources =
    turn.parts.find((p): p is Extract<ChatMessagePart, { type: 'sources' }> => p.type === 'sources')
      ?.sources ?? NO_SOURCES
  const typing = turn.phase === 'typing'
  const streaming = turn.status === 'streaming'

  // Keep the newest content in view while the turn grows, unless the reader
  // has scrolled up to look at something. Only the thread scrolls, never the page.
  const thread = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  useLayoutEffect(() => {
    const el = thread.current
    if (!el) return
    if (turn.phase === 'idle') stick.current = true
    if (stick.current) el.scrollTop = el.scrollHeight
  }, [turn.phase, turn.parts, turn.prompt])

  const replay = () => {
    setDraft('')
    onReplay()
  }

  return (
    <MotetSurface
      className={cn(
        'flex flex-col overflow-hidden rounded-[22px] border border-[var(--mt-border-default)] bg-[var(--mt-bg-canvas)] shadow-[var(--mt-shadow-popover)]',
        className,
      )}
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--mt-border-subtle)] bg-[var(--mt-bg-sidebar)] px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <StatusDot phase={turn.phase} />
          <span className="hidden text-[13px] font-medium text-[var(--mt-text-primary)] sm:inline">
            {copy.live}
          </span>
          <span
            className="truncate font-mono text-[11px] text-[var(--mt-text-tertiary)]"
            aria-live="polite"
          >
            {copy.status[turn.phase]}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <SegmentedControl<MotetTheme>
            size="xs"
            aria-label={copy.theme}
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'obsidian', label: 'Obsidian', icon: <Moon className="h-3 w-3" aria-hidden="true" /> },
              { value: 'paper', label: 'Paper', icon: <Sun className="h-3 w-3" aria-hidden="true" /> },
            ]}
          />
          <Button
            size="xs"
            variant="ghost"
            onClick={replay}
            leftIcon={<RotateCcw className="h-3 w-3" aria-hidden="true" />}
          >
            <span className="hidden sm:inline">{copy.replay}</span>
            <span className="sr-only sm:hidden">{copy.replay}</span>
          </Button>
        </div>
      </div>

      <div
        ref={thread}
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
        }}
        className="relative h-[440px] overflow-y-auto overscroll-contain sm:h-[480px]"
      >
        {turn.prompt === null && turn.parts.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <MotetMark size={34} className="text-[var(--mt-text-muted)]" />
            <p className="max-w-[260px] text-[13px] leading-relaxed text-[var(--mt-text-tertiary)]">
              {copy.empty}
            </p>
          </div>
        ) : (
          <div className="mx-auto flex max-w-[660px] flex-col gap-6 px-4 py-6 sm:px-6">
            {turn.prompt && <ChatMessage id="demo-user" role="user" content={turn.prompt} />}
            {turn.parts.length > 0 && (
              <ChatMessage
                id="demo-assistant"
                role="assistant"
                parts={turn.parts}
                streaming={streaming}
                modelName={copy.modelName}
                renderText={(part: TextPart) => (
                  <span className="whitespace-pre-line">{renderCited(part.text, sources)}</span>
                )}
                onVoteChange={() => {}}
                onRegenerate={replay}
              />
            )}
          </div>
        )}
      </div>

      <div className="shrink-0 px-2 pb-2 pt-1 sm:px-4 sm:pb-4">
        <div className="mx-auto max-w-[680px]">
          <PromptComposer
            compact
            value={typing ? turn.input : draft}
            onChange={(value) => {
              if (!typing) setDraft(value)
            }}
            onSubmit={replay}
            onStop={turn.finish}
            isStreaming={streaming}
            modes={modes}
            onModesChange={setModes}
            visibleModes={{ deepSearch: false }}
            disabledModes={{ web: streaming }}
            toolbar={
              <ModelSelector
                models={DEMO_MODELS}
                defaultValue="deepseek-v4-pro"
                itemLayout="name-only"
                compact
              />
            }
            placeholder={copy.placeholder}
          />
          <p className="mt-2 text-center text-[11px] text-[var(--mt-text-tertiary)]">{copy.caption}</p>
        </div>
      </div>
    </MotetSurface>
  )
}

function StatusDot({ phase }: { phase: DemoPhase }) {
  const live = phase !== 'idle' && phase !== 'done'
  return (
    <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
      {live && (
        <span className="absolute inset-0 animate-ping rounded-full bg-[var(--mt-text-primary)] opacity-40" />
      )}
      <span
        className={cn(
          'relative h-2 w-2 rounded-full',
          phase === 'idle'
            ? 'border border-[var(--mt-border-strong)]'
            : phase === 'done'
              ? 'bg-[var(--mt-status-success)]'
              : 'bg-[var(--mt-text-primary)]',
        )}
      />
    </span>
  )
}

/** The rail beside the demo: what it is, and which component renders which part of the turn. */
export function DemoScore({
  phase,
  lang,
  headingId,
}: {
  phase: DemoPhase
  lang: string
  headingId?: string
}) {
  const copy = getHomeCopy(lang).demo
  const current = DEMO_PHASES.indexOf(phase)

  return (
    <div>
      <h2
        id={headingId}
        className="text-balance text-xl font-semibold tracking-tight text-fd-foreground sm:text-2xl"
      >
        {copy.heading}
      </h2>
      <p className="mt-2.5 text-[14px] leading-relaxed text-fd-muted-foreground">{copy.sub}</p>
      <p className="mb-2 mt-8 font-mono text-[11px] uppercase tracking-[0.14em] text-fd-muted-foreground">
        {copy.scoreTitle}
      </p>
      <ol className="relative flex flex-col">
        {copy.score.map((item, i) => {
          const at = DEMO_PHASES.indexOf(item.phase)
          const state =
            at < current || phase === 'done' ? 'complete' : at === current ? 'active' : 'upcoming'
          return (
            <li
              key={item.phase}
              data-state={state}
              className={cn(
                'relative border-l py-3 pl-5 transition-colors duration-300',
                state === 'active' ? 'border-fd-foreground' : 'border-fd-border',
              )}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] tabular-nums text-fd-muted-foreground">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  className={cn(
                    'font-mono text-[12.5px] transition-colors duration-300',
                    state === 'upcoming' ? 'text-fd-muted-foreground' : 'text-fd-foreground',
                  )}
                >
                  {item.components}
                </span>
                {state === 'complete' && (
                  <Check className="h-3 w-3 text-fd-muted-foreground" aria-hidden="true" />
                )}
              </div>
              <p
                className={cn(
                  'mt-1 text-[13px] leading-relaxed transition-colors duration-300',
                  state === 'active' ? 'text-fd-foreground' : 'text-fd-muted-foreground',
                )}
              >
                {item.text}
              </p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    // matchMedia is only readable on the client, so the preference is read on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReduced(query.matches)
    const onChange = () => setReduced(query.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return reduced
}

/** Whether `ref` is on screen. Without IntersectionObserver, always. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>): boolean {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.25,
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return visible
}

/**
 * The live demo on the home page: the scripted turn plays while the window is
 * on screen and pauses when it is scrolled away. With reduced motion the
 * finished turn is shown straight away; Replay still plays it on request.
 *
 * The page passes the script for its locale (`getDemoScript(lang)`); without
 * one it plays `DEMO_SCRIPT`.
 */
export function ChatDemo({
  lang,
  headingId,
  script,
}: {
  lang: string
  headingId?: string
  script?: DemoScript
}) {
  const root = useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(root)
  const reduced = usePrefersReducedMotion()
  const [requested, setRequested] = useState(false)
  const turn = useSimulatedTurn({ auto: onScreen && (!reduced || requested), script })

  const { finish } = turn
  useEffect(() => {
    if (reduced && !requested) finish()
  }, [reduced, requested, finish])

  const replay = () => {
    setRequested(true)
    turn.reset()
  }

  // Watch the window itself, not the rail: on phones the rail stacks below
  // and would push the threshold far down the page.
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14">
      <div ref={root} className="min-w-0">
        <ChatDemoView turn={turn} lang={lang} onReplay={replay} />
      </div>
      <div className="lg:pt-3">
        <DemoScore phase={turn.phase} lang={lang} headingId={headingId} />
      </div>
    </div>
  )
}
