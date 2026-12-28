'use client'

import { FileImage, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { attachmentKind } from '../../lib/file-kind'
import { DEFAULT_MOTET_LABELS, labelText, useMotetLabels } from '../../lib/motet-labels'
import { useEscape } from '../../lib/use-escape'
import { useFocusTrap } from '../../lib/focus-trap'
import { MotetPortal } from '../../lib/portal'
import { usePaintLayer } from '../../lib/use-paint-layer'

/** Shape shared by composer attachments and `ChatMessage` file parts. */
export interface PreviewableAttachment {
  mediaType?: string
  name?: string
  filename?: string
  url?: string
}

/** Never put a remote or non-image URL into an `<img src>`. */
export function isImagePreview(file: PreviewableAttachment): boolean {
  return (
    attachmentKind(file.mediaType, file.name ?? file.filename) === 'image' &&
    (file.url?.startsWith('data:image/') ?? false)
  )
}

/** The 64px preview shared by the composer and `ChatMessage` file parts. */
export function AttachmentThumbnail({
  name,
  url,
  onRemove,
}: {
  name: string
  url?: string
  onRemove?: () => void
}) {
  const providerLabels = useMotetLabels()
  const [failed, setFailed] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  return (
    <div className="relative h-16 w-16 shrink-0">
      {failed ? (
        <div
          role="img"
          aria-label={name}
          data-mt-attachment-fallback
          className="flex h-16 w-16 items-center justify-center rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-hover)]"
        >
          <FileImage className="h-5 w-5 text-[var(--mt-file-image)]" aria-hidden="true" />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          aria-label={`${labelText(providerLabels.previewAttachment, DEFAULT_MOTET_LABELS.previewAttachment)} ${name}`}
          className="h-16 w-16 cursor-pointer overflow-hidden rounded-xl border border-[var(--mt-border-default)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          <img
            src={url}
            alt={name}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${labelText(providerLabels.removeAttachment, DEFAULT_MOTET_LABELS.removeAttachment)} ${name}`}
          className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-elevated)] text-[var(--mt-text-secondary)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
      {previewOpen && <ImagePreview name={name} url={url} onClose={() => setPreviewOpen(false)} />}
    </div>
  )
}

/** Portalled lightbox: theme inheritance, focus trap, Escape and backdrop close. */
function ImagePreview({ name, url, onClose }: { name: string; url?: string; onClose: () => void }) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  return (
    <>
      {/* Zero-size anchor so the portal inherits the surrounding Motet theme. */}
      <span ref={anchorRef} aria-hidden="true" style={{ display: 'none' }} />
      <MotetPortal themeFrom={anchorRef}>
        <PreviewPanel name={name} url={url} onClose={onClose} />
      </MotetPortal>
    </>
  )
}

/** Mounts inside the portal, so its panel ref is set before the focus trap runs. */
function PreviewPanel({ name, url, onClose }: { name: string; url?: string; onClose: () => void }) {
  const providerLabels = useMotetLabels()
  const panelRef = useRef<HTMLDivElement>(null)
  const zIndex = usePaintLayer(true)
  useFocusTrap(true, panelRef)
  useEscape(true, onClose)
  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-[var(--mt-bg-canvas)]/85 p-6 backdrop-blur-sm"
      style={{ zIndex }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${labelText(providerLabels.previewAttachment, DEFAULT_MOTET_LABELS.previewAttachment)} ${name}`}
        className="flex max-h-full max-w-full flex-col items-center gap-3"
      >
        <img
          src={url}
          alt={name}
          className="max-h-[80vh] max-w-[90vw] rounded-xl border border-[var(--mt-border-default)] object-contain"
        />
        <div className="inline-flex max-w-[90vw] items-center gap-3 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-elevated)] px-3 py-1.5">
          <span className="truncate text-xs text-[var(--mt-text-secondary)]">{name}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={labelText(providerLabels.closePreview, DEFAULT_MOTET_LABELS.closePreview)}
            className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
