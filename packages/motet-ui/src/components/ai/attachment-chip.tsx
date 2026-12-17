'use client'

import { FileImage, FileSpreadsheet, FileText, Paperclip, Presentation, X } from 'lucide-react'
import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import { attachmentKind, type AttachmentKind } from '../../lib/file-kind'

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

const FILE_ICON: Record<AttachmentKind, typeof FileText> = {
  pdf: FileText,
  sheet: FileSpreadsheet,
  doc: FileText,
  presentation: Presentation,
  image: FileImage,
  generic: Paperclip,
}

const FILE_COLOR: Record<AttachmentKind, string> = {
  pdf: 'text-[var(--mt-file-pdf)]',
  sheet: 'text-[var(--mt-file-sheet)]',
  doc: 'text-[var(--mt-file-doc)]',
  presentation: 'text-[var(--mt-file-presentation)]',
  image: 'text-[var(--mt-file-image)]',
  generic: 'text-[var(--mt-file-generic)]',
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
  const kind = attachmentKind(mediaType, name)
  const Icon = FILE_ICON[kind]
  const content = (
    <>
      <span data-mt-file-kind={kind} className={cn('inline-flex shrink-0', FILE_COLOR[kind])}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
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
          aria-label={`Remove ${name}`}
          className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-border-default)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
