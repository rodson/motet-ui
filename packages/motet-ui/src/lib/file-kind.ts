/** A file's visual family, used to pick a preview style and a type colour. */
export type AttachmentKind = 'pdf' | 'sheet' | 'doc' | 'image' | 'generic'

const EXTENSIONS: Record<Exclude<AttachmentKind, 'generic'>, string[]> = {
  pdf: ['pdf'],
  sheet: ['xls', 'xlsx', 'csv'],
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp', 'heic'],
  doc: ['doc', 'docx', 'ppt', 'pptx', 'txt', 'md', 'json', 'xml', 'log', 'yaml', 'yml'],
}

/** Media type first, filename extension as fallback for opaque uploads. */
export function attachmentKind(mediaType?: string, name = ''): AttachmentKind {
  const type = (mediaType ?? '').toLowerCase()
  const ext = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ''

  if (type === 'application/pdf' || ext === 'pdf') return 'pdf'
  if (type.includes('spreadsheet') || type.includes('excel') || type === 'text/csv' || EXTENSIONS.sheet.includes(ext)) return 'sheet'
  if (type.startsWith('image/') || EXTENSIONS.image.includes(ext)) return 'image'
  if (
    type.includes('word') ||
    type.includes('presentation') ||
    type.startsWith('text/') && !EXTENSIONS.sheet.includes(ext) ||
    EXTENSIONS.doc.includes(ext)
  ) return 'doc'
  return 'generic'
}
