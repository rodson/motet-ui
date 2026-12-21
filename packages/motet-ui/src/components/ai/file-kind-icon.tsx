'use client'

import { File, FileChartColumn, FileImage, FileSpreadsheet, FileText, FileType } from 'lucide-react'
import { cn } from '../../lib/utils'
import { attachmentKind, type AttachmentKind } from '../../lib/file-kind'

export interface FileKindIconProps {
  /** Filename, used with `mediaType` to derive the kind when `kind` is absent. */
  name?: string
  mediaType?: string
  /** Explicit kind, when the host already knows it. */
  kind?: AttachmentKind
  className?: string
}

/** Every marker shares the folded-corner `File*` silhouette, stroke and size. */
const FILE_ICON: Record<AttachmentKind, typeof FileText> = {
  pdf: FileType,
  sheet: FileSpreadsheet,
  doc: FileText,
  presentation: FileChartColumn,
  image: FileImage,
  generic: File,
}

const FILE_COLOR: Record<AttachmentKind, string> = {
  pdf: 'text-[var(--mt-file-pdf)]',
  sheet: 'text-[var(--mt-file-sheet)]',
  doc: 'text-[var(--mt-file-doc)]',
  presentation: 'text-[var(--mt-file-presentation)]',
  image: 'text-[var(--mt-file-image)]',
  generic: 'text-[var(--mt-file-generic)]',
}

/** The coloured, shape-distinct file marker shared by chips, file parts and preview tabs. */
export function FileKindIcon({ name = '', mediaType, kind, className }: FileKindIconProps) {
  const resolved = kind ?? attachmentKind(mediaType, name)
  const Icon = FILE_ICON[resolved]
  return (
    <span
      data-mt-file-kind={resolved}
      className={cn('inline-flex shrink-0 items-center justify-center', FILE_COLOR[resolved], className)}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </span>
  )
}
