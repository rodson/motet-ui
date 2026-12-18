'use client'

import { X } from 'lucide-react'
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { decodeDataText, isLocalDataUrl, previewKind, type PreviewKind } from '../../lib/file-kind'
import { useRovingIndex } from '../../lib/use-roving-index'
import { FileKindIcon } from './file-kind-icon'

/** One opened file in the preview pane. The host owns the list and the active id. */
export interface PreviewFile {
  id: string
  name: string
  mediaType: string
  url: string
}

export interface FilePreviewPaneProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'> {
  /** Tabs in display order; dedupe and close state belong to the host. */
  tabs?: PreviewFile[]
  activeId?: string | null
  onSelect?: (id: string) => void
  onClose?: (id: string) => void
  /** Renders a dismiss button for the whole pane when given. */
  onCloseAll?: () => void
  /** Message for file types no browser viewer can show. */
  unsupportedLabel?: string
  /** Accessible label of the pane's dismiss button. */
  closeAllLabel?: string
  /**
   * Optional custom viewer. Called after the local `data:` URL check, before
   * the built-in viewers; return null or undefined to fall back to them.
   */
  renderPreview?: (file: PreviewFile, kind: PreviewKind) => ReactNode | null | undefined
}

/**
 * A tabbed viewer for opened attachments. Only local `data:` URLs are handed
 * to a viewer; PDFs use an iframe, images an img, text a decoded pre.
 */
export const FilePreviewPane = forwardRef<HTMLDivElement, FilePreviewPaneProps>(
  function FilePreviewPane(
    {
      tabs = [],
      activeId = null,
      onSelect,
      onClose,
      onCloseAll,
      renderPreview,
      unsupportedLabel = 'Preview is not available for this file type.',
      closeAllLabel = 'Close preview panel',
      className,
      ...props
    },
    ref,
  ) {
    const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.id === activeId))
    const { getItemProps } = useRovingIndex({
      count: tabs.length,
      activeIndex,
      onActiveIndexChange: (index) => {
        const tab = tabs[index]
        if (tab) onSelect?.(tab.id)
      },
    })
    const active = tabs.find((tab) => tab.id === activeId) ?? null

    return (
      <div
        ref={ref}
        data-slot="file-preview-pane"
        className={cn('flex h-full min-w-0 flex-col bg-[var(--mt-bg-surface)]', className)}
        {...props}
      >
        <div role="tablist" aria-label="Open files" className="flex min-h-12 shrink-0 items-stretch gap-1 overflow-hidden border-b border-[var(--mt-border-subtle)] px-2">
          {tabs.map((tab, index) => {
            const isActive = tab.id === activeId
            return (
              <div key={tab.id} className="group relative flex min-w-0 items-center">
                <div className={cn(
                  'relative flex h-9 min-w-[16px] flex-1 items-center rounded-md transition-colors',
                  isActive
                    ? 'bg-[var(--mt-bg-elevated)] hover:bg-[var(--mt-bg-hover)]'
                    : 'group-hover:bg-[var(--mt-bg-hover)]',
                )}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    title={tab.name}
                    {...getItemProps(index)}
                    onClick={() => onSelect?.(tab.id)}
                    className={cn(
                      'relative flex h-full min-w-0 flex-1 items-center gap-1 rounded-sm px-1.5 text-[13px] font-medium transition-colors cursor-pointer',
                      'group-hover:pr-4 group-focus-within:pr-4 pointer-coarse:pr-6',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
                      isActive
                        ? 'text-[var(--mt-text-primary)]'
                        : 'text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-secondary)]',
                    )}
                  >
                    <FileKindIcon name={tab.name} mediaType={tab.mediaType} />
                    <span className="min-w-0 max-w-[160px] truncate">{tab.name}</span>
                  </button>
                  {onClose && (
                    <button
                      type="button"
                      onClick={() => onClose(tab.id)}
                      aria-label={`Close ${tab.name}`}
                      className="absolute right-0.5 top-1/2 inline-flex h-3 w-3 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--mt-text-tertiary)] opacity-0 transition-opacity duration-0 group-hover:duration-150 group-hover:opacity-100 hover:text-[var(--mt-text-primary)] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] pointer-coarse:right-0 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:opacity-100!"
                    >
                      <X className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          {onCloseAll && (
            <button
              type="button"
              onClick={onCloseAll}
              aria-label={closeAllLabel}
              className="ml-auto inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center self-center rounded-md text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div role="tabpanel" className="min-h-0 flex-1 overflow-auto">
          {active && <PreviewBody file={active} unsupportedLabel={unsupportedLabel} renderPreview={renderPreview} />}
        </div>
      </div>
    )
  },
)

function PreviewBody({ file, unsupportedLabel, renderPreview }: {
  file: PreviewFile
  unsupportedLabel: string
  renderPreview?: (file: PreviewFile, kind: PreviewKind) => ReactNode | null | undefined
}) {
  const unavailable = <Placeholder name={file.name} label={unsupportedLabel} />
  if (!isLocalDataUrl(file.url)) return unavailable
  const kind = previewKind(file)
  const custom = renderPreview?.(file, kind)
  if (custom != null) return custom
  switch (kind) {
    case 'pdf':
      return <iframe src={file.url} title={file.name} className="h-full w-full border-0" />
    case 'image':
      return (
        <div className="flex h-full items-center justify-center p-4">
          <img src={file.url} alt={file.name} className="max-h-full max-w-full object-contain" />
        </div>
      )
    case 'text': {
      const text = decodeDataText(file.url)
      return text === null
        ? unavailable
        : <pre className="whitespace-pre-wrap p-4 text-sm text-[var(--mt-text-primary)]">{text}</pre>
    }
    default:
      return unavailable
  }
}

function Placeholder({ name, label }: { name: string; label: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-sm font-medium text-[var(--mt-text-primary)]" title={name}>{name}</p>
      <p className="text-xs text-[var(--mt-text-tertiary)]">{label}</p>
    </div>
  )
}
