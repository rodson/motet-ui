import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilePreviewPane, type PreviewFile } from '@/components/ai/file-preview-pane'

const pdf: PreviewFile = { id: 'a', name: 'a.pdf', mediaType: 'application/pdf', url: 'data:application/pdf;base64,AAAA' }
const txt: PreviewFile = { id: 'b', name: 'notes.txt', mediaType: 'text/plain', url: 'data:text/plain;base64,aGVsbG8=' }
const png: PreviewFile = { id: 'd', name: 'shot.png', mediaType: 'image/png', url: 'data:image/png;base64,BBBB' }
const xlsx: PreviewFile = { id: 'c', name: 'c.xlsx', mediaType: 'application/vnd.ms-excel', url: 'data:application/vnd.ms-excel;base64,CCCC' }

function Harness(props: Partial<Parameters<typeof FilePreviewPane>[0]> = {}) {
  return <FilePreviewPane onSelect={() => {}} onClose={() => {}} {...props} />
}

describe('FilePreviewPane', () => {
  it('renders one roving tab per file', () => {
    render(<Harness tabs={[pdf, txt]} activeId="b" />)

    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.getByRole('tab', { name: 'notes.txt' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'notes.txt' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'a.pdf' })).toHaveAttribute('tabindex', '-1')
  })

  it('selects, closes and dismisses through the host callbacks', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onClose = vi.fn()
    const onCloseAll = vi.fn()
    render(<Harness tabs={[pdf, txt]} activeId="a" onSelect={onSelect} onClose={onClose} onCloseAll={onCloseAll} />)

    await user.click(screen.getByRole('tab', { name: 'notes.txt' }))
    expect(onSelect).toHaveBeenCalledWith('b')
    await user.click(screen.getByRole('button', { name: 'Close notes.txt' }))
    expect(onClose).toHaveBeenCalledWith('b')
    await user.click(screen.getByRole('button', { name: 'Close preview panel' }))
    expect(onCloseAll).toHaveBeenCalledTimes(1)
  })

  it('reveals a tab close button on hover or keyboard focus, not just tab focus', () => {
    render(<Harness tabs={[pdf, txt]} activeId="a" onClose={() => {}} />)

    const tab = screen.getByRole('tab', { name: 'a.pdf' }).parentElement?.parentElement
    expect(tab?.className).toContain('group')
    const close = screen.getByRole('button', { name: 'Close a.pdf' })
    expect(close.className).toContain('opacity-0')
    expect(close.className).toContain('group-hover:opacity-100')
    expect(close.className).not.toContain('group-focus-within:opacity-100')
    expect(close.className).toContain('focus-visible:opacity-100')
    // `!` keeps the touch fallback above a host's own `opacity-0` utility.
    expect(close.className).toContain('pointer-coarse:opacity-100!')
  })

  it('gives each tab a readable close icon and a 24px hit area', () => {
    render(<Harness tabs={[pdf, txt]} activeId="a" />)

    const close = screen.getByRole('button', { name: 'Close a.pdf' })
    expect(close.className.split(' ')).toContain('h-6')
    expect(close.className.split(' ')).toContain('w-6')
    expect(close.querySelector('svg')?.getAttribute('class')).toContain('h-4 w-4')
    // 24px button inset by 2px must not cover the label on hover.
    expect(screen.getByRole('tab', { name: 'a.pdf' }).className).toContain('group-hover:pr-7')
    expect(screen.getByRole('tab', { name: 'a.pdf' }).className).toContain('group-focus-within:pr-7')
  })

  it('shrinks tab labels instead of scrolling the tab bar', () => {
    render(<Harness tabs={[pdf, txt, png, xlsx]} activeId="a" />)

    const tablist = screen.getByRole('tablist')
    expect(tablist.className).not.toContain('overflow-x-auto')

    for (const tab of screen.getAllByRole('tab')) {
      const wrapper = tab.parentElement
      expect(wrapper?.className).toContain('min-w-')
      expect(wrapper?.className).not.toContain('shrink-0')
      expect(tab.className).toContain('min-w-0')
      expect(tab.querySelector('[data-mt-file-kind]')?.nextElementSibling?.className).toContain('truncate')
      expect(tab).toHaveAttribute('title')
    }
  })

  it('draws a pill-shaped active tab with a coloured file-kind icon', () => {
    const { rerender } = render(<Harness tabs={[pdf, txt]} activeId="a" onClose={() => {}} onCloseAll={() => {}} />)

    const tablist = screen.getByRole('tablist')
    expect(tablist.className).not.toContain('overflow-x-auto')
    expect(tablist.className).toContain('items-stretch')
    expect(tablist.className).toContain('gap-1')

    const activeTab = screen.getByRole('tab', { name: 'a.pdf' })
    const inactiveTab = screen.getByRole('tab', { name: 'notes.txt' })
    expect(activeTab.querySelector('[data-mt-file-kind="pdf"] svg')?.getAttribute('class')).toContain('h-3.5 w-3.5')
    expect(activeTab.querySelector('[data-mt-file-kind="pdf"]')?.className).toContain('text-[var(--mt-file-pdf)]')
    expect(inactiveTab.querySelector('[data-mt-file-kind="doc"]')).not.toBeNull()

    const active = activeTab.parentElement
    const inactive = inactiveTab.parentElement
    expect(inactive?.className).toContain('rounded-md')
    expect(inactive?.className).toContain('group-hover:bg-[var(--mt-bg-hover)]')
    expect(inactive?.className).toContain('min-w-[16px]')
    expect(active?.className).toContain('bg-[var(--mt-bg-elevated)]')
    expect(active?.className).toContain('hover:bg-[var(--mt-bg-hover)]')
    expect(activeTab.querySelector('.bg-\\[var\\(--mt-text-primary\\)\\]')).toBeNull()
    // No hairline separators: pill fill and spacing define the tab extents.
    expect(active?.parentElement?.className).not.toContain('border-l')
    expect(inactive?.parentElement?.className).not.toContain('border-l')
    expect(tablist.className).not.toContain('border-l')

    // The close button overlays its own pill, with padding reserved while it is visible.
    expect(activeTab.className).toContain('group-hover:pr-7')
    expect(activeTab.className).toContain('pointer-coarse:pr-6')
    const close = screen.getByRole('button', { name: 'Close a.pdf' })
    expect(close.parentElement).toBe(active)
    expect(close.className).toContain('absolute')
    expect(close.className).toContain('opacity-0')
    expect(close.className).toContain('group-hover:opacity-100')
    expect(close.className).toContain('pointer-coarse:right-0')
    // Fade in smoothly, but hide instantly on leave: a fading × would sit over
    // the label as soon as the hover-only padding reserve is removed.
    expect(close.className).toContain('duration-0')
    expect(close.className).toContain('group-hover:duration-150')
    expect(screen.getByRole('button', { name: 'Close preview panel' })).toBeInTheDocument()

    rerender(<Harness tabs={[pdf, txt]} activeId="b" onClose={() => {}} onCloseAll={() => {}} />)
    expect(screen.getByRole('tab', { name: 'notes.txt' }).parentElement?.className).toContain('bg-[var(--mt-bg-elevated)]')
    expect(screen.getByRole('tab', { name: 'a.pdf' }).parentElement?.className).toContain('group-hover:bg-[var(--mt-bg-hover)]')
  })

  it('moves the selection with the arrow keys like the library Tabs', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<Harness tabs={[pdf, txt]} activeId="a" onSelect={onSelect} />)

    await user.click(screen.getByRole('tab', { name: 'a.pdf' }))
    await user.keyboard('{ArrowRight}')
    expect(onSelect).toHaveBeenCalledWith('b')
  })

  it('uses an iframe for PDFs, an img for images and a pre for text', () => {
    const { rerender } = render(<Harness tabs={[pdf]} activeId="a" />)
    expect(screen.getByRole('tabpanel').querySelector('iframe')).toHaveAttribute('src', pdf.url)

    rerender(<Harness tabs={[png]} activeId="d" />)
    expect(screen.getByRole('img', { name: 'shot.png' })).toHaveAttribute('src', png.url)

    rerender(<Harness tabs={[txt]} activeId="b" />)
    expect(screen.getByText('hello')).toBeInTheDocument()
  })

  it('explains unsupported types and never loads a remote URL', () => {
    const { rerender } = render(<Harness tabs={[xlsx]} activeId="c" />)
    expect(screen.getByText(/Preview is not available/)).toBeInTheDocument()

    rerender(<Harness tabs={[{ ...pdf, url: 'https://example.com/a.pdf' }]} activeId="a" />)
    expect(screen.getByRole('tabpanel').querySelector('iframe')).toBeNull()
    expect(screen.getByText(/Preview is not available/)).toBeInTheDocument()
  })

  it('accepts a localizable label for unsupported types', () => {
    render(<Harness tabs={[xlsx]} activeId="c" unsupportedLabel="无法预览此文件" />)
    expect(screen.getByText('无法预览此文件')).toBeInTheDocument()
  })

  it('renders a custom body for unsupported kinds', () => {
    render(<Harness tabs={[xlsx]} activeId="c" renderPreview={() => <p>Custom spreadsheet</p>} />)
    expect(screen.getByText('Custom spreadsheet')).toBeInTheDocument()
    expect(screen.queryByText(/Preview is not available/)).toBeNull()
  })

  it('passes the file and preview kind, and falls back when the viewer returns null', () => {
    const renderPreview = vi.fn(() => null)
    const { rerender } = render(<Harness tabs={[xlsx]} activeId="c" renderPreview={renderPreview} />)
    expect(renderPreview).toHaveBeenCalledWith(xlsx, 'unsupported')
    expect(screen.getByText(/Preview is not available/)).toBeInTheDocument()

    rerender(<Harness tabs={[pdf]} activeId="a" renderPreview={renderPreview} />)
    expect(renderPreview).toHaveBeenLastCalledWith(pdf, 'pdf')
    expect(screen.getByRole('tabpanel').querySelector('iframe')).toHaveAttribute('src', pdf.url)
  })

  it('never offers a remote URL to the custom viewer', () => {
    const renderPreview = vi.fn(() => <p>Custom</p>)
    render(<Harness tabs={[{ ...xlsx, url: 'https://example.com/c.xlsx' }]} activeId="c" renderPreview={renderPreview} />)
    expect(renderPreview).not.toHaveBeenCalled()
    expect(screen.getByText(/Preview is not available/)).toBeInTheDocument()
  })
})
