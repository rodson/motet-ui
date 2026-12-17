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
    expect(label.parentElement?.className).toContain('max-w-[240px]')
    expect(label.parentElement?.className).toContain('border-[var(--mt-border-default)]')
    expect(label.parentElement?.className).toContain('hover:bg-[var(--mt-bg-hover)]')
    expect(document.querySelector('[data-mt-file-kind="pdf"]')?.className).toContain('text-[var(--mt-file-pdf)]')
    expect(screen.queryByText('application/pdf')).toBeNull()
  })

  it('shows the type icon for a name that is only a media type', () => {
    render(<AttachmentChip name="text/csv" mediaType="text/csv" />)

    expect(screen.getAllByText('text/csv')).toHaveLength(1)
    expect(document.querySelector('[data-mt-file-kind="sheet"]')).not.toBeNull()
  })

  it('offers an optional remove button', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<AttachmentChip name="report.pdf" mediaType="application/pdf" onRemove={onRemove} />)

    await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
