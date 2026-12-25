'use client'

import { Check, Moon, RotateCcw, Sun } from 'lucide-react'
import {
  Button,
  ChatMessage,
  Conversation,
  MotetMark,
  PromptComposer,
  SegmentedControl,
  ToolApproval,
  cn,
  type ComposerModes,
  type ProcessStep,
  type ToolApprovalLabels,
} from 'motet-ui'
import { useEffect, useRef, useState } from 'react'
import { MotetSurface } from '@/components/motet-surface'
import { useMotetTheme, type MotetTheme } from '@/components/theme'
import {
  DEMO_PHASES,
  findApprovalChild,
  getDemoScript,
  useSimulatedTurn,
  type DemoPhase,
  type DemoScript,
  type SimulatedTurn,
} from '@/lib/demo'
import { getHomeCopy } from '@/lib/home-copy'

/** English labels are ToolApproval's defaults; Chinese overrides them. */
const APPROVAL_LABELS_ZH: ToolApprovalLabels = {
  approve: '批准',
  deny: '拒绝',
  approved: '已批准',
  denied: '已拒绝',
  arguments: '参数',
}

export interface ChatDemoViewProps {
  turn: SimulatedTurn
  lang: string
  /** The script whose approval data the waiting step shows. Defaults to the locale's script. */
  script?: DemoScript
  /** Plays the turn again. Defaults to `turn.reset`. */
  onReplay?: () => void
  className?: string
}

/** The home page's chat window: a Motet surface showing the turn as it plays. */
export function ChatDemoView({
  turn,
  lang,
  script,
  onReplay = turn.reset,
  className,
}: ChatDemoViewProps) {
  const copy = getHomeCopy(lang).demo
  const { theme, setTheme } = useMotetTheme()
  const [draft, setDraft] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ think: true, web: true })
  const [decision, setDecision] = useState<'approved' | 'denied' | null>(null)
  const activeScript = script ?? getDemoScript(lang)
  const approval = activeScript.approval
  // The card is anchored on the approval step's id, so it stays on the
  // timeline after that step has settled.
  const approvalStepId = findApprovalChild(activeScript.process.steps)?.id

  const typing = turn.phase === 'typing'
  const streaming = turn.status === 'streaming'

  // A new turn starts from idle; Replay clears the decision there.
  useEffect(() => {
    if (turn.phase === 'idle') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDecision(null)
    }
  }, [turn.phase])

  // Other steps keep the timeline's default body. Decisions are local to this
  // view: only advance() ever changes the turn.
  const renderStepDetail = (step: ProcessStep) =>
    step.id === approvalStepId ? (
      <ToolApproval
        title={approval.title}
        description={approval.description}
        args={approval.args}
        status={decision ?? (turn.phase === 'approval' ? 'pending' : 'approved')}
        onApprove={() => setDecision('approved')}
        onDeny={() => setDecision('denied')}
        labels={lang === 'zh' ? APPROVAL_LABELS_ZH : undefined}
      />
    ) : undefined

  const replay = () => {
    setDraft('')
    setDecision(null)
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

      <Conversation deps={[turn.phase, turn.parts]} className="h-[440px] sm:h-[480px]">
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
                renderStepDetail={renderStepDetail}
              />
            )}
          </div>
        )}
      </Conversation>

      <div className="shrink-0 px-2 pb-2 pt-1 sm:px-4 sm:pb-4">
        <div className="mx-auto max-w-[680px]">
          <PromptComposer
            value={typing ? turn.input : draft}
            onChange={(value) => {
              if (!typing) setDraft(value)
            }}
            onSubmit={replay}
            onStop={turn.finish}
            isStreaming={streaming}
            modes={modes}
            onModesChange={setModes}
            placeholder={copy.placeholder}
          />
          <p className="mt-2 text-center text-[11px] text-[var(--mt-text-tertiary)]">{copy.caption}</p>
          <p className="text-center text-[11px] text-[var(--mt-text-tertiary)]">
            {copy.decisionNotice}
          </p>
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
        <ChatDemoView turn={turn} lang={lang} script={script} onReplay={replay} />
      </div>
      <div className="lg:pt-3">
        <DemoScore phase={turn.phase} lang={lang} headingId={headingId} />
      </div>
    </div>
  )
}
