import { describe, expect, it } from 'vitest'
import { attachmentKind } from '@/lib/file-kind'

describe('attachmentKind', () => {
  it('recognises PDFs from media type and extension', () => {
    expect(attachmentKind('application/pdf', 'report')).toBe('pdf')
    expect(attachmentKind('application/octet-stream', 'report.PDF')).toBe('pdf')
  })

  it('recognises spreadsheets and images', () => {
    expect(attachmentKind('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'a.xlsx')).toBe('sheet')
    expect(attachmentKind('text/csv', 'a.csv')).toBe('sheet')
    expect(attachmentKind('text/csv', 'noext')).toBe('sheet')
    expect(attachmentKind('image/png', 'a.png')).toBe('image')
    expect(attachmentKind('', 'photo.JPEG')).toBe('image')
  })

  it('recognises documents and falls back to generic', () => {
    expect(attachmentKind('application/msword', 'a.doc')).toBe('doc')
    expect(attachmentKind('text/markdown', 'notes.md')).toBe('doc')
    expect(attachmentKind('application/x-unknown', 'a.bin')).toBe('generic')
    expect(attachmentKind(undefined, '')).toBe('generic')
  })
})
