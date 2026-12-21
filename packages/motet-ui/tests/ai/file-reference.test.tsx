import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FileReference } from '@/components/ai/file-reference'

describe('FileReference', () => {
  it('uses a subtle Motet chip with the shared file icon for every kind', () => {
    const cases = [
      ['report.pdf', 'application/pdf', 'pdf'],
      ['sheet.xls', 'application/vnd.ms-excel', 'sheet'],
      ['notes.md', 'text/markdown', 'doc'],
      ['deck.pptx', 'application/vnd.ms-powerpoint', 'presentation'],
      ['shot.png', 'image/png', 'image'],
      ['a.bin', 'application/x-unknown', 'generic'],
    ] as const
    for (const [name, mediaType, kind] of cases) {
      const { container, unmount } = render(<FileReference name={name} mediaType={mediaType} />)
      const reference = container.querySelector('[data-mt-file-reference]')
      expect(reference?.querySelector('[data-mt-file-kind]')).toHaveAttribute('data-mt-file-kind', kind)
      expect(reference?.className).toContain('rounded-full')
      expect(reference?.className).toContain('border-[var(--mt-border-default)]')
      expect(reference?.className).toContain('bg-[var(--mt-bg-subtle)]')
      expect(reference?.className).toContain('hover:bg-[var(--mt-bg-active)]')
      const icon = reference?.querySelector('[data-mt-file-kind] svg')
      expect(icon?.getAttribute('class')).toContain('h-3.5 w-3.5')
      expect(reference?.textContent).not.toMatch(/\b(PDF|XLS|DOC|PPT|IMG|FILE)\b/)
      unmount()
    }
  })

  it('renders the name as a chip button that opens the file', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    const { container } = render(
      <FileReference name="箱子（10保温杯）-sg.pdf" mediaType="application/pdf" onOpen={onOpen} />,
    )

    const button = screen.getByRole('button', { name: 'Open 箱子（10保温杯）-sg.pdf' })
    expect(button.className).toContain('text-[var(--mt-text-primary)]')
    expect(button.className).not.toContain('hover:underline')
    // Hover feedback is a chip background change, not a text decoration.
    expect(button.parentElement?.className).toContain('hover:bg-[var(--mt-bg-active)]')
    expect(button.parentElement?.className).toContain('transition-colors')
    expect(button.className).toContain('truncate')
    expect(button).toHaveAttribute('title', '箱子（10保温杯）-sg.pdf')
    expect(container.querySelector('a[href]')).toBeNull()

    await user.click(button)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('keeps the name as plain text without an open handler and never renders a link', () => {
    const { container } = render(<FileReference name="report.pdf" mediaType="application/pdf" />)

    expect(screen.queryByRole('button')).toBeNull()
    expect(container.querySelector('a[href]')).toBeNull()
    expect(screen.getByText('report.pdf')).toHaveAttribute('title', 'report.pdf')
  })
})
