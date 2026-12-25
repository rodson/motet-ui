'use client'

import { Check, Copy, Eye, EyeOff } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DEFAULT_MOTET_LABELS, useMotetLabels } from '../../lib/motet-labels'
import { Input, type InputProps } from './input'

export interface ApiKeyInputProps
  extends Omit<InputProps, 'value' | 'onChange' | 'rightSlot' | 'mono' | 'defaultValue' | 'type'> {
  value: string
  /** When given, the field is editable while the key is revealed. */
  onChange?: (value: string) => void
  /** Fires after each successful copy. */
  onCopy?: () => void
  /** Fires when the clipboard is unavailable or the write is rejected. */
  onCopyError?: (error: unknown) => void
  /** How long the "copied" state shows before resetting itself. */
  copiedResetMs?: number
}

const iconButton =
  'p-1.5 rounded-lg text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'

/** `aria-label` needs a string; non-text provider labels keep English. */
function labelText(label: ReactNode, fallback: string): string {
  return typeof label === 'string' || typeof label === 'number' ? String(label) : fallback
}

export function ApiKeyInput({
  label = 'API key',
  value = '',
  onChange,
  onCopy,
  onCopyError,
  copiedResetMs = 1800,
  ...props
}: ApiKeyInputProps) {
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  const providerLabels = useMotetLabels()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  const masked =
    value.length > 12 ? `${value.slice(0, 7)}${'•'.repeat(18)}${value.slice(-4)}` : '•'.repeat(20)

  const handleCopy = () => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (!clipboard) {
      onCopyError?.(new Error('Clipboard is not available'))
      return
    }
    clipboard.writeText(value).then(
      () => {
        if (mounted.current) {
          setCopied(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setCopied(false), copiedResetMs)
        }
        onCopy?.()
      },
      (error: unknown) => onCopyError?.(error),
    )
  }

  const editable = revealed && onChange !== undefined

  return (
    <Input
      label={label}
      mono
      {...props}
      readOnly={!editable}
      value={revealed ? value : masked}
      onChange={editable ? (event) => onChange(event.target.value) : undefined}
      rightSlot={
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            className={iconButton}
            aria-label={revealed ? 'Hide API key' : 'Reveal API key'}
          >
            {revealed ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className={iconButton}
            aria-label={
              copied
                ? labelText(providerLabels.copied, DEFAULT_MOTET_LABELS.copied)
                : labelText(providerLabels.copyApiKey, DEFAULT_MOTET_LABELS.copyApiKey)
            }
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--mt-status-success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      }
    />
  )
}
