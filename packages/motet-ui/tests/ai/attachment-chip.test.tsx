import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AttachmentChip } from '@/components/ai/attachment-chip'

describe('AttachmentChip', () => {
  it('uses a coloured type icon instead of a media-type badge', () => {
    render(<AttachmentChip name="report.pdf" mediaType="application/pdf" />)
    const label = screen.getByText('report.pdf')

    expect(label).toHaveAttribute('title', 'report.pdf')
    expect(label.className).toContain('truncate')
    const chip = document.querySelector('[data-mt-attachment-chip]')
    expect(chip?.className).toContain('max-w-[240px]')
    expect(chip?.className).toContain('border-[var(--mt-border-default)]')
    expect(chip?.className).toContain('hover:bg-[var(--mt-bg-hover)]')
    expect(document.querySelector('[data-mt-file-kind="pdf"]')?.className).toContain('text-[var(--mt-file-pdf)]')
    expect(screen.queryByText('application/pdf')).toBeNull()
  })

  it('uses the shared file-outline icon for PDFs', () => {
    render(<AttachmentChip name="report.pdf" mediaType="application/pdf" />)

    const icon = document.querySelector('[data-mt-file-kind="pdf"]')
    expect(icon?.className).toContain('text-[var(--mt-file-pdf)]')
    expect(icon?.querySelector('svg')?.getAttribute('class')).toContain('h-3.5 w-3.5')
  })

  it('shows the type icon for a name that is only a media type', () => {
    render(<AttachmentChip name="text/csv" mediaType="text/csv" />)

    expect(screen.getAllByText('text/csv')).toHaveLength(1)
    expect(document.querySelector('[data-mt-file-kind="sheet"]')).not.toBeNull()
  })

  it('gives presentations their own colour and icon family', () => {
    render(<AttachmentChip name="deck.pptx" mediaType="application/vnd.ms-powerpoint" />)
    const icon = document.querySelector('[data-mt-file-kind="presentation"]')
    expect(icon).not.toBeNull()
    expect(icon?.className).toContain('text-[var(--mt-file-presentation)]')
  })

  it('opens the file from the chip without firing remove', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    const onRemove = vi.fn()
    render(<AttachmentChip name="report.pdf" mediaType="application/pdf" onOpen={onOpen} onRemove={onRemove} />)

    await user.click(screen.getByRole('button', { name: 'Open report.pdf' }))
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onRemove).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('renders no open button without an open handler', () => {
    render(<AttachmentChip name="report.pdf" mediaType="application/pdf" />)
    expect(screen.queryByRole('button', { name: 'Open report.pdf' })).toBeNull()
  })

  it('offers an optional remove button', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<AttachmentChip name="report.pdf" mediaType="application/pdf" onRemove={onRemove} />)

    await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
