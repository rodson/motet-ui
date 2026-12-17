import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { AttachmentThumbnail, isImagePreview } from '@/components/ai/attachment-thumbnail'

describe('AttachmentThumbnail', () => {
  it('loads only local data:image URLs', () => {
    expect(isImagePreview({ mediaType: 'image/png', url: 'data:image/png;base64,AAAA' })).toBe(true)
    expect(isImagePreview({ mediaType: 'image/png', url: 'https://example.com/a.png' })).toBe(false)
    expect(isImagePreview({ mediaType: 'application/pdf', url: 'data:application/pdf;base64,AAAA' })).toBe(false)
  })

  it('renders a preview with the name as alt', () => {
    render(<AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" />)
    expect(screen.getByRole('img', { name: 'shot.png' })).toHaveAttribute('src', 'data:image/png;base64,AAAA')
  })

  it('falls back to an icon when the data URL fails to load', () => {
    const { container } = render(<AttachmentThumbnail name="shot.png" url="data:image/png;base64,broken" />)

    fireEvent.error(screen.getByRole('img', { name: 'shot.png' }))
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('img', { name: 'shot.png' })).toHaveAttribute('data-mt-attachment-fallback')
  })

  it('opens a full-size preview and closes it on Escape', async () => {
    const user = userEvent.setup()
    render(<AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" />)

    await user.click(screen.getByRole('button', { name: 'Preview shot.png' }))
    const dialog = await screen.findByRole('dialog', { name: 'Preview shot.png' })
    expect(dialog.querySelector('img')).toHaveAttribute('alt', 'shot.png')
    expect(dialog.querySelector('img')).toHaveAttribute('src', 'data:image/png;base64,AAAA')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('traps focus in the preview and returns it to the thumbnail', async () => {
    const user = userEvent.setup()
    render(<AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" />)
    const trigger = screen.getByRole('button', { name: 'Preview shot.png' })

    await user.click(trigger)
    await screen.findByRole('dialog', { name: 'Preview shot.png' })
    expect(screen.getByRole('button', { name: 'Close preview' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(trigger).toHaveFocus()
  })

  it('closes the preview from its close button', async () => {
    const user = userEvent.setup()
    render(<AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" />)

    await user.click(screen.getByRole('button', { name: 'Preview shot.png' }))
    await screen.findByRole('dialog', { name: 'Preview shot.png' })
    await user.click(screen.getByRole('button', { name: 'Close preview' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('offers an optional remove button', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" onRemove={onRemove} />)

    await user.click(screen.getByRole('button', { name: 'Remove shot.png' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
