import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Checkbox } from '@/components/foundation/checkbox'

describe('Checkbox', () => {
  it('toggles uncontrolled and reports onCheckedChange', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    const { unmount } = render(
      <Checkbox label="Archive logs" onCheckedChange={onCheckedChange} />,
    )
    const box = screen.getByRole('checkbox', { name: 'Archive logs' })
    expect(box).toHaveAttribute('type', 'button')
    expect(box).toHaveAttribute('aria-checked', 'false')
    await user.click(box)
    expect(box).toHaveAttribute('aria-checked', 'true')
    await user.click(box)
    expect(box).toHaveAttribute('aria-checked', 'false')
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]])

    unmount()
    render(<Checkbox label="Archive logs" defaultChecked />)
    expect(screen.getByRole('checkbox', { name: 'Archive logs' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('honors controlled checked', async () => {
    const onCheckedChange = vi.fn()
    const { rerender } = render(
      <Checkbox label="Archive logs" checked={false} onCheckedChange={onCheckedChange} />,
    )
    const box = screen.getByRole('checkbox', { name: 'Archive logs' })
    await userEvent.click(box)
    expect(onCheckedChange).toHaveBeenCalledWith(true)
    expect(box).toHaveAttribute('aria-checked', 'false')

    rerender(<Checkbox label="Archive logs" checked onCheckedChange={onCheckedChange} />)
    expect(box).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(box)
    expect(onCheckedChange).toHaveBeenLastCalledWith(false)
    expect(box).toHaveAttribute('aria-checked', 'true')
  })

  it('keeps mixed until the host clears indeterminate', async () => {
    const onCheckedChange = vi.fn()
    const { rerender, container } = render(
      <Checkbox label="Select all" indeterminate onCheckedChange={onCheckedChange} />,
    )
    const box = screen.getByRole('checkbox', { name: 'Select all' })
    expect(box).toHaveAttribute('aria-checked', 'mixed')
    await userEvent.click(box)
    expect(onCheckedChange).toHaveBeenCalledWith(true)
    expect(box).toHaveAttribute('aria-checked', 'mixed')
    await userEvent.click(box)
    expect(onCheckedChange.mock.calls).toEqual([[true], [true]])
    expect(box).toHaveAttribute('aria-checked', 'mixed')
    expect(container.querySelector('input')).toBeNull()

    rerender(<Checkbox label="Select all" onCheckedChange={onCheckedChange} />)
    expect(box).toHaveAttribute('aria-checked', 'true')
  })

  it('supports keyboard activation and focus ring', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    const ref = createRef<HTMLButtonElement>()
    render(
      <Checkbox
        ref={ref}
        label="Archive logs"
        className="custom-x"
        size="sm"
        onCheckedChange={onCheckedChange}
      />,
    )
    const box = screen.getByRole('checkbox', { name: 'Archive logs' })
    expect(ref.current).toBe(box)
    expect(ref.current?.classList.contains('custom-x')).toBe(true)
    expect(box.className).toContain('focus-visible:ring-2')
    expect(box.className).toContain('focus-visible:ring-[var(--mt-border-strong)]')
    box.focus()
    expect(box).toHaveFocus()
    await user.keyboard(' ')
    expect(box).toHaveAttribute('aria-checked', 'true')
    await user.keyboard('{Enter}')
    expect(box).toHaveAttribute('aria-checked', 'false')
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]])
  })

  it('renders label and description with axe clean', async () => {
    const { container } = render(
      <Checkbox
        label="Archive logs"
        description="Keep older runs for review"
        defaultChecked
      />,
    )
    const box = screen.getByRole('checkbox', { name: 'Archive logs' })
    expect(box).toHaveAttribute('aria-checked', 'true')
    const description = screen.getByText('Keep older runs for review')
    expect(description).toBeInTheDocument()
    expect(box).toHaveAttribute('aria-describedby', description.id)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders on the server without window', () => {
    const spy = vi.spyOn(document, 'querySelector')
    vi.stubGlobal('window', undefined)
    try {
      const html = renderToString(
        <Checkbox label="Archive logs" description="Keep older runs for review" indeterminate />,
      )
      expect(html).toContain('type="button"')
      expect(html).toContain('role="checkbox"')
      expect(html).toContain('aria-checked="mixed"')
      expect(spy).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
      spy.mockRestore()
    }
  })

  it('does not toggle when disabled and renders no native input', async () => {
    const onCheckedChange = vi.fn()
    const { container } = render(
      <Checkbox label="Archive logs" disabled onCheckedChange={onCheckedChange} />,
    )
    expect(screen.getByRole('checkbox')).toBeDisabled()
    await userEvent.click(screen.getByRole('checkbox'))
    expect(onCheckedChange).not.toHaveBeenCalled()
    expect(container.querySelector('input')).toBeNull()
  })
})
