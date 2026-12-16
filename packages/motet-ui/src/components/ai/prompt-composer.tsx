'use client'

import { ArrowUp, Brain, Globe, Paperclip, Square, X } from 'lucide-react'
import {
  forwardRef,
  useEffect,
  useRef,
  type ChangeEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { ModelSelector, type AIModelOption } from './model-selector'

export interface ComposerAttachment {
  id: string
  name: string
  size?: number
  mediaType?: string
}

export interface ComposerModes {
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
  /** Both `modes` and `onModesChange` are needed to show the chips at all. */
  modes?: ComposerModes
  onModesChange?: (next: ComposerModes) => void
  /** Optional slot after the chips and picker, for one more control of your own. */
  toolbar?: ReactNode
  /** With `onModelChange`, renders a `ModelSelector` from these options. */
  models?: AIModelOption[]
  model?: string
  onModelChange?: (id: string) => void
  disabledModes?: Partial<Record<keyof ComposerModes, boolean>>
  noModelsLabel?: string
  /** Host-owned submit gate: the field and chips stay usable when false. */
  canSubmit?: boolean
  /** Attachments already chosen by the host, shown as chips when `onAttach` is also given. */
  attachments?: ComposerAttachment[]
  /** With `attachments`, shows the attach button and file input and reports the chosen files. */
  onAttach?: (files: File[]) => void
  /** When given, each attachment chip gets a remove button that calls this with its id. */
  onRemoveAttachment?: (id: string) => void
  /** Accepted file types forwarded to the file input, e.g. `image/*,.pdf`. */
  accept?: string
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
      placeholder = 'Ask anything…',
      modes,
      onModesChange,
      toolbar,
      models,
      model,
      onModelChange,
      disabledModes,
      noModelsLabel = 'No models configured',
      canSubmit = true,
      attachments,
      onAttach,
      onRemoveAttachment,
      accept,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    // Fit the height to the content on every value change, so edits made by
    // the host (clearing after submit, filling from a starter) refit it too.
    useEffect(() => {
      const el = textareaRef.current
      if (!el) return
      el.style.height = 'auto'
      const next = Math.min(el.scrollHeight, MAX_HEIGHT)
      el.style.height = next > 0 ? `${next}px` : ''
    }, [value])

    const canSend = value.trim().length > 0 && canSubmit
    const showModes = modes !== undefined && onModesChange !== undefined
    const showPicker = models !== undefined && onModelChange !== undefined
    const showAttachments = attachments !== undefined && onAttach !== undefined

    const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.currentTarget.files ?? [])
      e.currentTarget.value = ''
      onAttach?.(files)
    }

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
      e.preventDefault()
      if (!isStreaming && canSend) onSubmit()
    }

    const toggleMode = (key: keyof ComposerModes) => {
      if (!modes || !onModesChange || disabledModes?.[key]) return
      onModesChange({ ...modes, [key]: !modes[key] })
    }

    return (
      <div
        ref={ref}
        className={cn(
          'w-full rounded-[26px] border bg-[var(--mt-bg-composer)] transition-all duration-200',
          'border-[var(--mt-border-default)] hover:border-[var(--mt-border-strong)] focus-within:border-[var(--mt-border-strong)]',
          'px-3.5 pt-3 pb-2.5',
          className,
        )}
        style={{ boxShadow: 'var(--mt-shadow-composer)', ...style }}
        {...props}
      >
        {showAttachments && attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {attachments.map((file) => (
              <div
                key={file.id}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-hover)] px-2.5 py-1 text-xs text-[var(--mt-text-secondary)]"
              >
                <Paperclip className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate text-[var(--mt-text-primary)]">{file.name}</span>
                {file.size !== undefined && (
                  <span className="shrink-0 tabular-nums">{formatAttachmentSize(file.size)}</span>
                )}
                {file.mediaType && (
                  <span className="shrink-0 rounded bg-[var(--mt-bg-composer)] px-1 text-[10px] text-[var(--mt-text-tertiary)]">
                    {file.mediaType}
                  </span>
                )}
                {onRemoveAttachment && (
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(file.id)}
                    aria-label={`Remove ${file.name}`}
                    className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-border-default)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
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
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Message"
          className="w-full resize-none bg-transparent text-[14.5px] leading-relaxed text-[var(--mt-text-primary)] placeholder:text-[var(--mt-text-tertiary)] focus:outline-none max-h-[180px]"
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {showModes && (
              <>
                <ModeChip
                  active={modes.think}
                  disabled={disabledModes?.think}
                  onClick={() => toggleMode('think')}
                  icon={<Brain className="h-3.5 w-3.5" aria-hidden="true" />}
                  label="Think"
                />
                <ModeChip
                  active={modes.web}
                  disabled={disabledModes?.web}
                  onClick={() => toggleMode('web')}
                  icon={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
                  label="Search"
                />
              </>
            )}
            {showPicker &&
              (models.length === 0 ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-8 items-center rounded-full border border-[var(--mt-border-default)] bg-transparent px-3 text-xs font-medium text-[var(--mt-text-secondary)] opacity-45 cursor-not-allowed"
                >
                  {noModelsLabel}
                </button>
              ) : (
                <ModelSelector
                  compact
                  itemLayout="name-only"
                  models={models}
                  value={model}
                  onChange={onModelChange}
                />
              ))}
            {showAttachments && (
              <>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept={accept}
                  onChange={handleFilesSelected}
                  className="hidden"
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  aria-label="Attach files"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mt-border-default)] bg-transparent text-[var(--mt-text-secondary)] transition-all duration-150 cursor-pointer hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
                >
                  <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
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

function formatAttachmentSize(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function ModeChip({
  active,
  disabled = false,
  onClick,
  icon,
  label,
}: {
  active: boolean
  disabled?: boolean
  onClick: () => void
  icon: ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-all duration-150 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
        active
          ? 'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border-transparent shadow-xs'
          : 'bg-transparent text-[var(--mt-text-secondary)] border-[var(--mt-border-default)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)]',
        disabled && 'opacity-45 cursor-not-allowed',
        disabled && !active && 'hover:bg-transparent hover:text-[var(--mt-text-secondary)]',
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}
