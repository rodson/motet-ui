import { describe, expect, it } from 'vitest'
import { attachmentKind, decodeDataText, isLocalDataUrl, previewKind } from '@/lib/file-kind'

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

  it('recognises presentations independently of documents', () => {
    expect(attachmentKind('application/vnd.ms-powerpoint', 'deck.PPT')).toBe('presentation')
    expect(attachmentKind('application/vnd.openxmlformats-officedocument.presentationml.presentation', 'a.pptx')).toBe('presentation')
    expect(attachmentKind('', 'deck.pptx')).toBe('presentation')
    expect(attachmentKind('application/vnd.ms-powerpoint', 'opaque')).toBe('presentation')
    expect(attachmentKind('application/vnd.openxmlformats-officedocument.presentationml.presentation', 'opaque')).toBe('presentation')
    expect(attachmentKind('application/msword', 'a.doc')).toBe('doc')
  })

  it('recognises documents and falls back to generic', () => {
    expect(attachmentKind('application/msword', 'a.doc')).toBe('doc')
    expect(attachmentKind('text/markdown', 'notes.md')).toBe('doc')
    expect(attachmentKind('application/x-unknown', 'a.bin')).toBe('generic')
    expect(attachmentKind(undefined, '')).toBe('generic')
  })
})

describe('preview helpers', () => {
  it('picks a viewer from the media type and extension', () => {
    expect(previewKind({ mediaType: 'application/pdf', name: 'a' })).toBe('pdf')
    expect(previewKind({ mediaType: 'application/octet-stream', name: 'a.pdf' })).toBe('pdf')
    expect(previewKind({ mediaType: 'image/png', name: 'a.png' })).toBe('image')
    expect(previewKind({ mediaType: 'text/markdown', name: 'notes.md' })).toBe('text')
    expect(previewKind({ mediaType: 'application/vnd.ms-excel', name: 'c.xlsx' })).toBe('unsupported')
  })

  it('only accepts local data URLs', () => {
    expect(isLocalDataUrl('data:application/pdf;base64,AAAA')).toBe(true)
    expect(isLocalDataUrl('https://example.com/a.pdf')).toBe(false)
  })

  it('decodes a data URL for text previews', () => {
    expect(decodeDataText('data:text/plain;base64,aGVsbG8=')).toBe('hello')
    expect(decodeDataText('data:text/plain,hello%20world')).toBe('hello world')
    expect(decodeDataText('https://example.com/a.txt')).toBeNull()
  })
})
