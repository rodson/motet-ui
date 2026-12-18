'use client'

import { Download, ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { FileKindIcon } from './file-kind-icon'

export interface ArtifactFile {
  id: string
  name: string
  mediaType: string
  size?: number
  diff?: { before: string; after: string }
}

export interface ArtifactCardProps {
  artifacts: ArtifactFile[]
  onOpenArtifact?: (artifact: ArtifactFile) => void
  onDownloadArtifact?: (artifact: ArtifactFile) => void
}

/** Bytes as a short label; `size` is optional host data, never a fetched resource. */
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  return `${Number.isInteger(kb) ? kb : kb.toFixed(1)} KB`
}

/** A bounded plain-text unified-diff hunk. There is no editor or HTML renderer. */
function unifiedDiff(before: string, after: string): string {
  const lines = (text: string) => {
    const parts = text.split('\n')
    // A trailing newline is not a phantom empty line.
    if (parts.length > 1 && parts[parts.length - 1] === '') parts.pop()
    return parts
  }
  const a = lines(before)
  const b = lines(after)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  ) end++
  const removed = a.slice(start, a.length - end)
  const added = b.slice(start, b.length - end)
  if (removed.length === 0 && added.length === 0) return ''
  return [
    '--- before',
    '+++ after',
    `@@ -${start + 1},${removed.length} +${start + 1},${added.length} @@`,
    ...removed.map((line) => `-${line}`),
    ...added.map((line) => `+${line}`),
  ].join('\n')
}

function ActionButton({
  label,
  onClick,
  icon,
}: {
  label: string
  onClick: () => void
  icon: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--mt-border-default)] px-2 py-1 text-[11px] text-[var(--mt-text-secondary)] transition-colors hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
    >
      <span aria-hidden="true" className="inline-flex">{icon}</span>
      {label}
    </button>
  )
}

/**
 * Workspace artifacts for an `artifact` part: name, size, an optional plain-text
 * diff and two host-owned callbacks. Nothing here loads a URL, links anywhere or
 * downloads a file — the host decides what open and download mean.
 */
export function ArtifactCard({ artifacts, onOpenArtifact, onDownloadArtifact }: ArtifactCardProps) {
  if (artifacts.length === 0) return null
  return (
    <div data-slot="artifact-part" className="flex w-full flex-col gap-2">
      {artifacts.map((artifact) => {
        const diff = artifact.diff ? unifiedDiff(artifact.diff.before, artifact.diff.after) : ''
        return (
          <div
            key={artifact.id}
            data-mt-artifact
            data-artifact-id={artifact.id}
            className="w-full overflow-hidden rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]"
          >
            <div className="flex flex-wrap items-center gap-2 px-3 py-2">
              <FileKindIcon name={artifact.name} mediaType={artifact.mediaType} />
              <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--mt-text-primary)]" title={artifact.name}>
                {artifact.name}
              </span>
              {artifact.size !== undefined && Number.isFinite(artifact.size) && artifact.size >= 0 && (
                <span className="shrink-0 font-mono text-[11px] text-[var(--mt-text-tertiary)]">
                  {formatSize(artifact.size)}
                </span>
              )}
              {onOpenArtifact && (
                <ActionButton
                  label={`Open ${artifact.name}`}
                  onClick={() => onOpenArtifact(artifact)}
                  icon={<ExternalLink className="h-3 w-3" aria-hidden="true" />}
                />
              )}
              {onDownloadArtifact && (
                <ActionButton
                  label={`Download ${artifact.name}`}
                  onClick={() => onDownloadArtifact(artifact)}
                  icon={<Download className="h-3 w-3" aria-hidden="true" />}
                />
              )}
            </div>
            {diff && (
              <div className="border-t border-[var(--mt-border-subtle)] px-3 py-2">
                <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--mt-text-tertiary)]">
                  Diff
                </p>
                <pre
                  data-slot="artifact-diff"
                  className="m-0 max-h-[min(50vh,320px)] overflow-auto whitespace-pre font-mono text-[11px] leading-relaxed text-[var(--mt-text-secondary)]"
                >
                  {diff}
                </pre>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
