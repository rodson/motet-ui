import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FileKindIcon } from '@/components/ai/file-kind-icon'

describe('FileKindIcon', () => {
  it('gives PDFs and documents distinct glyphs on the same file outline', () => {
    const { container, rerender } = render(<FileKindIcon name="a.pdf" mediaType="application/pdf" />)
    const pdf = container.querySelector('[data-mt-file-kind="pdf"]')
    expect(pdf?.className).toContain('text-[var(--mt-file-pdf)]')
    const pdfSvg = pdf?.querySelector('svg')
    expect(pdfSvg).not.toBeNull()
    expect(pdfSvg).toHaveAttribute('aria-hidden', 'true')
    expect(pdfSvg?.getAttribute('class')).toContain('h-3.5 w-3.5')

    rerender(<FileKindIcon name="notes.md" mediaType="text/markdown" />)
    const doc = container.querySelector('[data-mt-file-kind="doc"]')
    expect(doc?.className).toContain('text-[var(--mt-file-doc)]')
    const docSvg = doc?.querySelector('svg')
    // Same folded-corner file silhouette, different inner glyph.
    expect(pdfSvg?.querySelector('path')?.getAttribute('d')).toBe(docSvg?.querySelector('path')?.getAttribute('d'))
    expect(pdfSvg?.textContent).toBe('')
    expect(pdfSvg?.innerHTML).not.toBe(docSvg?.innerHTML)
  })

  it('gives sheets, presentations, images and unknown files their own colour and icon', () => {
    const cases = [
      ['a.xlsx', 'application/vnd.ms-excel', 'sheet', '--mt-file-sheet'],
      ['deck.pptx', 'application/vnd.ms-powerpoint', 'presentation', '--mt-file-presentation'],
      ['shot.png', 'image/png', 'image', '--mt-file-image'],
      ['a.bin', 'application/x-unknown', 'generic', '--mt-file-generic'],
    ] as const
    const outlines: string[] = []
    for (const [name, mediaType, kind, token] of cases) {
      const { container, unmount } = render(<FileKindIcon name={name} mediaType={mediaType} />)
      const icon = container.querySelector(`[data-mt-file-kind="${kind}"]`)
      expect(icon?.className).toContain(`text-[var(${token})]`)
      const svg = icon?.querySelector('svg')
      expect(svg?.getAttribute('class')).toContain('h-3.5 w-3.5')
      outlines.push(svg?.querySelector('path')?.getAttribute('d') ?? '')
      unmount()
    }
    // One line weight and one folded-corner silhouette across the whole family.
    expect(new Set(outlines).size).toBe(1)
  })

  it('lets an explicit kind win over the name and media type', () => {
    const { container } = render(<FileKindIcon name="a.pdf" mediaType="application/pdf" kind="image" />)
    expect(container.querySelector('[data-mt-file-kind="image"]')).not.toBeNull()
    expect(container.querySelector('[data-mt-file-kind="pdf"]')).toBeNull()
  })
})
