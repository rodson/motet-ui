'use client'

import {
  ArrowUp,
  AudioLines,
  Brain,
  FileText,
  Globe,
  Image as ImageIcon,
  Paperclip,
  Radar,
  Square,
  X,
} from 'lucide-react'
import {
  forwardRef,
  useEffect,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'

export interface ComposerAttachment {
  id: string
  name: string
  kind: 'file' | 'image'
  size: string
}

export interface ComposerModes {
  deepSearch: boolean
  think: boolean
  web: boolean
}

export interface PromptComposerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit' | 'children'> {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onStop?: () => void
  isStreaming?: boolean
  placeholder?: string
  modes: ComposerModes
  onModesChange: (next: ComposerModes) => void
  /** Chips the host cannot enable right now; they stay visible but disabled. */
  disabledModes?: Partial<Record<keyof ComposerModes, boolean>>
  /** Chips the host does not offer; they are not rendered at all. */
  visibleModes?: Partial<Record<keyof ComposerModes, boolean>>
  attachments?: ComposerAttachment[]
  onAddAttachment?: () => void
  onRemoveAttachment?: (id: string) => void
  /** Renders in the bottom toolbar beside the mode chips. */
  toolbar?: ReactNode
  /** Shows the voice button while the input is empty. */
  onVoiceTrigger?: () => void
  compact?: boolean
}

const MAX_HEIGHT = 180

const primaryButton =
  'inline-flex items-center justify-center rounded-full bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] hover:bg-[var(--mt-accent-solid-hover)] transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'

export const PromptComposer = forwardRef<HTMLDivElement, PromptComposerProps>(
  function PromptComposer(
    {
      value,
      onChange,
      onSubmit,
      onStop,
      isStreaming = false,
      placeholder = 'Ask anything, or type / for commands…',
      modes,
      onModesChange,
      disabledModes,
      visibleModes,
      attachments = [],
      onAddAttachment,
      onRemoveAttachment,
      toolbar,
      onVoiceTrigger,
      compact = false,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    // Fit the height to the content on every value change, so edits made by
    // the host (clearing after submit, filling from a starter) refit it too.
    useEffect(() => {
      const el = textareaRef.current
      if (!el) return
      el.style.height = 'auto'
      const next = Math.min(el.scrollHeight, MAX_HEIGHT)
      el.style.height = next > 0 ? `${next}px` : ''
    }, [value])

    const canSend = value.trim().length > 0

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
      e.preventDefault()
      if (!isStreaming && canSend) onSubmit()
    }

    const toggleMode = (key: keyof ComposerModes) => {
      if (visibleModes?.[key] === false || disabledModes?.[key]) return
      onModesChange({ ...modes, [key]: !modes[key] })
    }

    return (
      <div
        ref={ref}
        className={cn(
          'w-full rounded-[26px] border bg-[var(--mt-bg-composer)] transition-all duration-200',
          'border-[var(--mt-border-default)] hover:border-[var(--mt-border-strong)] focus-within:border-[var(--mt-border-strong)]',
          compact ? 'px-3.5 pt-3 pb-2.5' : 'px-4 pt-3.5 pb-3',
          className,
        )}
        style={{ boxShadow: 'var(--mt-shadow-composer)', ...style }}
        {...props}
      >
        {attachments.length > 0 && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-subtle)] pl-2.5 pr-1.5 py-1 text-xs text-[var(--mt-text-primary)] motet-animate-fade-in"
              >
                {att.kind === 'image' ? (
                  <ImageIcon
                    className="h-3.5 w-3.5 text-[var(--mt-text-secondary)]"
                    aria-hidden="true"
                  />
                ) : (
                  <FileText
                    className="h-3.5 w-3.5 text-[var(--mt-text-secondary)]"
                    aria-hidden="true"
                  />
                )}
                <span className="max-w-[140px] truncate font-medium">{att.name}</span>
                <span className="font-mono text-[10px] text-[var(--mt-text-tertiary)]">
                  {att.size}
                </span>
                {onRemoveAttachment && (
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(att.id)}
                    className="ml-0.5 rounded-full p-0.5 text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
                    aria-label={`Remove ${att.name}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          rows={compact ? 1 : 2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Message"
          className="w-full resize-none bg-transparent text-[14.5px] leading-relaxed text-[var(--mt-text-primary)] placeholder:text-[var(--mt-text-tertiary)] focus:outline-none max-h-[180px]"
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {onAddAttachment && (
              <button
                type="button"
                onClick={onAddAttachment}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mt-border-subtle)] bg-transparent text-[var(--mt-text-secondary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] hover:border-[var(--mt-border-default)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
                title="Attach file"
                aria-label="Attach file"
              >
                <Paperclip className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {visibleModes?.deepSearch !== false && (
              <ModeChip
                active={modes.deepSearch}
                disabled={disabledModes?.deepSearch}
                onClick={() => toggleMode('deepSearch')}
                icon={<Radar className="h-3.5 w-3.5" aria-hidden="true" />}
                label="Deep search"
              />
            )}
            {visibleModes?.think !== false && (
              <ModeChip
                active={modes.think}
                disabled={disabledModes?.think}
                onClick={() => toggleMode('think')}
                icon={<Brain className="h-3.5 w-3.5" aria-hidden="true" />}
                label="Think"
              />
            )}
            {visibleModes?.web !== false && (
              <ModeChip
                active={modes.web}
                disabled={disabledModes?.web}
                onClick={() => toggleMode('web')}
                icon={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
                label="Search"
              />
            )}
            {toolbar}
          </div>

          <div className="ml-auto flex items-center gap-2">
            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className={cn(primaryButton, 'h-9 w-9')}
                aria-label="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              </button>
            ) : !canSend && onVoiceTrigger ? (
              <button
                type="button"
                onClick={onVoiceTrigger}
                className={cn(primaryButton, 'h-9 gap-1.5 px-3.5 text-xs font-medium')}
                aria-label="Start voice mode"
              >
                <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
                <span aria-hidden="true">Voice</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSend}
                onClick={onSubmit}
                className={cn(primaryButton, 'h-9 w-9 disabled:opacity-45 disabled:pointer-events-none')}
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    )
  },
)

function ModeChip({
  active,
  onClick,
  icon,
  label,
  disabled = false,
}: {
  active: boolean
  onClick: () => void
  icon: ReactNode
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer',
        active
          ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border-transparent shadow-xs'
          : 'bg-transparent text-[var(--mt-text-secondary)] border-[var(--mt-border-default)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)]',
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}
