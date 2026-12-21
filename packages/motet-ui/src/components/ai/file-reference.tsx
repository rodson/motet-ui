'use client'

import { cn } from '../../lib/utils'
import { FileKindIcon } from './file-kind-icon'

export interface FileReferenceProps {
  name: string
  mediaType?: string
  /** Makes the filename a button that asks the host to open the file. */
  onOpen?: () => void
}

/** A chip-styled inline file mention for user messages. */
export function FileReference({ name, mediaType, onOpen }: FileReferenceProps) {
  return (
    <span
      data-mt-file-reference
      className={cn(
        'inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-[var(--mt-border-default)] px-2 py-0.5 align-middle text-xs transition-colors',
        'bg-[var(--mt-bg-subtle)] hover:bg-[var(--mt-bg-active)]',
      )}
    >
      <FileKindIcon name={name} mediaType={mediaType} />
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${name}`}
          title={name}
          className="min-w-0 max-w-[240px] cursor-pointer truncate text-left text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          {name}
        </button>
      ) : (
        <span className="min-w-0 max-w-[240px] truncate text-[var(--mt-text-primary)]" title={name}>
          {name}
        </span>
      )}
    </span>
  )
}
