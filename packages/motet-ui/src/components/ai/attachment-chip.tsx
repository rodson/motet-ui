'use client'

import { X } from 'lucide-react'
import type { HTMLAttributes } from 'react'
import { DEFAULT_MOTET_LABELS, labelText, useMotetLabels } from '../../lib/motet-labels'
import { cn } from '../../lib/utils'
import { FileKindIcon } from './file-kind-icon'

export interface AttachmentChipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  name: string
  mediaType?: string
  /** Renders a remove button when present. The host owns the list and the id. */
  onRemove?: () => void
  /** Makes the chip a button that asks the host to open the file. */
  onOpen?: () => void
  /** Optional `data-slot` for a renderer that identifies its parts. */
  dataSlot?: string
}

/** The one attachment row shared by the composer and `ChatMessage` file parts. */
export function AttachmentChip({
  name,
  mediaType,
  onRemove,
  onOpen,
  dataSlot,
  className,
  ...props
}: AttachmentChipProps) {
  const providerLabels = useMotetLabels()
  const content = (
    <>
      <FileKindIcon name={name} mediaType={mediaType} />
      <span className="min-w-0 truncate text-[var(--mt-text-primary)]" title={name}>
        {name}
      </span>
    </>
  )
  return (
    <div
      data-slot={dataSlot}
      data-mt-attachment-chip
      className={cn(
        'inline-flex max-w-[240px] items-center gap-1.5 rounded-full border border-[var(--mt-border-default)] px-2 py-1 text-xs text-[var(--mt-text-secondary)] transition-colors duration-150 hover:bg-[var(--mt-bg-hover)]',
        className,
      )}
      {...props}
    >
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${name}`}
          className="inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          {content}
        </button>
      ) : (
        <span className="inline-flex min-w-0 items-center gap-1.5">{content}</span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${labelText(providerLabels.removeAttachment, DEFAULT_MOTET_LABELS.removeAttachment)} ${name}`}
          className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-border-default)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
