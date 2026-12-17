/** A file's visual family, used to pick a preview style and a type colour. */
export type AttachmentKind = 'pdf' | 'sheet' | 'doc' | 'presentation' | 'image' | 'generic'

const EXTENSIONS: Record<Exclude<AttachmentKind, 'generic'>, string[]> = {
  pdf: ['pdf'],
  sheet: ['xls', 'xlsx', 'csv'],
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp', 'heic'],
  presentation: ['ppt', 'pptx'],
  doc: ['doc', 'docx', 'txt', 'md', 'json', 'xml', 'log', 'yaml', 'yml'],
}

/** Media type first, filename extension as fallback for opaque uploads. */
export function attachmentKind(mediaType?: string, name = ''): AttachmentKind {
  const type = (mediaType ?? '').toLowerCase()
  const ext = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ''

  if (type === 'application/pdf' || ext === 'pdf') return 'pdf'
  if (type.includes('spreadsheet') || type.includes('excel') || type === 'text/csv' || EXTENSIONS.sheet.includes(ext)) return 'sheet'
  if (type.startsWith('image/') || EXTENSIONS.image.includes(ext)) return 'image'
  if (type.includes('presentation') || type.includes('powerpoint') || EXTENSIONS.presentation.includes(ext)) return 'presentation'
  if (
    type.includes('word') ||
    type.startsWith('text/') && !EXTENSIONS.sheet.includes(ext) ||
    EXTENSIONS.doc.includes(ext)
  ) return 'doc'
  return 'generic'
}

/** Viewer family for an opened attachment. */
export type PreviewKind = 'pdf' | 'image' | 'text' | 'unsupported'

const TEXT_EXTENSIONS = ['txt', 'md', 'csv', 'json', 'log', 'xml', 'yaml', 'yml']

/** Media type first, filename extension as a fallback. */
export function previewKind(file: { mediaType?: string; name?: string }): PreviewKind {
  const type = (file.mediaType ?? '').toLowerCase()
  const ext = (file.name ?? '').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ''
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf'
  if (type.startsWith('image/')) return 'image'
  if (type.startsWith('text/') || TEXT_EXTENSIONS.includes(ext)) return 'text'
  return 'unsupported'
}

/** Only local data URLs may reach an iframe, img or text preview. */
export function isLocalDataUrl(url: string): boolean {
  return url.startsWith('data:')
}

/** Decodes a data: URL for the plain-text viewer; null when unreadable. */
export function decodeDataText(url: string): string | null {
  const match = /^data:([^,]*),([\s\S]*)$/.exec(url)
  if (!match) return null
  const [, meta, payload] = match
  try {
    const bytes = meta.includes(';base64')
      ? Uint8Array.from(atob(payload), (char) => char.charCodeAt(0))
      : new TextEncoder().encode(decodeURIComponent(payload))
    return new TextDecoder().decode(bytes)
  } catch {
    return null
  }
}
