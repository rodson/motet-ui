import { Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react'
import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking'

export interface VoiceWaveProps extends HTMLAttributes<HTMLDivElement> {
  state: VoiceState
  muted?: boolean
  onToggleMute?: () => void
  onEnd?: () => void
  /** Input/output level from 0 to 1; scales the bar amplitude. Defaults to 1. */
  level?: number
  /** Overrides the status text per state. */
  labels?: Partial<Record<VoiceState, string>>
}

const BAR_HEIGHTS = [34, 62, 85, 48, 95, 70, 52, 88, 60, 40, 76, 44]

const DEFAULT_LABELS: Record<VoiceState, string> = {
  idle: 'Waiting for voice input',
  listening: 'Listening…',
  thinking: 'Thinking…',
  speaking: 'Speaking…',
}

const clampLevel = (level: number) =>
  Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 1

export const VoiceWave = forwardRef<HTMLDivElement, VoiceWaveProps>(function VoiceWave(
  { state, muted = false, onToggleMute, onEnd, level = 1, labels, className, ...props },
  ref,
) {
  const label = muted ? 'Microphone muted' : (labels?.[state] ?? DEFAULT_LABELS[state])
  const active = !muted && (state === 'listening' || state === 'speaking')
  const amplitude = clampLevel(level)

  return (
    <div
      ref={ref}
      className={cn(
        'flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-5 py-4 w-full',
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={cn(
            'relative flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300',
            state === 'speaking'
              ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border-transparent shadow-md'
              : 'bg-[var(--mt-bg-subtle)] text-[var(--mt-text-primary)] border-[var(--mt-border-default)]',
          )}
        >
          {active && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[var(--mt-text-primary)] opacity-25 animate-ping"
            />
          )}
          {state === 'speaking' ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : muted ? (
            <MicOff className="h-4 w-4 text-[var(--mt-status-danger)]" aria-hidden="true" />
          ) : (
            <Mic className="h-4 w-4" aria-hidden="true" />
          )}
        </div>

        <div role="status" aria-live="polite" className="flex flex-col">
          <span className="text-sm font-medium text-[var(--mt-text-primary)]">{label}</span>
        </div>
      </div>

      {/* Minimalist monochrome waveform */}
      <div className="flex items-center gap-1 h-9 px-2" aria-hidden="true">
        {BAR_HEIGHTS.map((h, i) => (
          <span
            key={i}
            className={cn(
              'w-[3px] rounded-full transition-all duration-200',
              active
                ? 'bg-[var(--mt-text-primary)] motet-animate-voice-bar'
                : state === 'thinking'
                  ? 'bg-[var(--mt-text-secondary)] animate-pulse'
                  : 'bg-[var(--mt-border-strong)]',
            )}
            style={{
              height: active ? `${h * amplitude}%` : state === 'thinking' ? '36%' : '20%',
              animationDelay: `${i * 75}ms`,
              animationDuration: state === 'speaking' ? '0.8s' : '1.15s',
            }}
          />
        ))}
      </div>

      <div className="flex items-center gap-2">
        {onToggleMute && (
          <button
            type="button"
            onClick={onToggleMute}
            className={cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
              muted
                ? 'bg-[var(--mt-status-danger-bg)] border-[var(--mt-status-danger)]/30 text-[var(--mt-status-danger)]'
                : 'bg-[var(--mt-bg-subtle)] border-[var(--mt-border-default)] text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)]',
            )}
            aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
          >
            {muted ? (
              <MicOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Mic className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
        {onEnd && (
          <button
            type="button"
            onClick={onEnd}
            aria-label="End voice session"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--mt-status-danger-bg)] border border-[var(--mt-status-danger)]/30 px-3.5 text-xs font-medium text-[var(--mt-status-danger)] hover:brightness-110 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          >
            <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>End</span>
          </button>
        )}
      </div>
    </div>
  )
})
