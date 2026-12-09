import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Tooltip } from '@/components/foundation/tooltip'
import { useEscape } from '@/lib/use-escape'

describe('Tooltip', () => {
  it('is hidden until the trigger is focused, then described by the bubble', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip content="Copy to clipboard">
        <button type="button">Copy</button>
      </Tooltip>,
    )
    expect(screen.queryByRole('tooltip')).toBeNull()
    await user.tab()
    const bubble = await screen.findByRole('tooltip')
    expect(bubble).toHaveTextContent('Copy to clipboard')
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveAttribute(
      'aria-describedby',
      bubble.id,
    )
  })

  it('hides on blur and removes aria-describedby', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip content="Tip">
        <button type="button">A</button>
      </Tooltip>,
    )
    await user.tab()
    await screen.findByRole('tooltip')
    await user.tab()
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
    expect(screen.getByRole('button', { name: 'A' })).not.toHaveAttribute('aria-describedby')
  })

  it('shows on hover and hides on leave', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip content="Tip">
        <button type="button">A</button>
      </Tooltip>,
    )
    await user.hover(screen.getByRole('button'))
    await screen.findByRole('tooltip')
    await user.unhover(screen.getByRole('button'))
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
  })

  it('preserves an existing aria-describedby on the trigger', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip content="Tip">
        <button type="button" aria-describedby="other">
          A
        </button>
      </Tooltip>,
    )
    await user.tab()
    const bubble = await screen.findByRole('tooltip')
    expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', `other ${bubble.id}`)
  })

  it('Escape dismisses the tooltip without firing an underlying layer', async () => {
    const user = userEvent.setup()
    const underlying = vi.fn()
    function Host() {
      useEscape(true, underlying)
      return (
        <Tooltip content="Tip">
          <button type="button">A</button>
        </Tooltip>
      )
    }
    render(<Host />)
    await user.tab()
    await screen.findByRole('tooltip')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
    expect(underlying).not.toHaveBeenCalled()
    // With the tooltip gone the underlying layer is the top one again.
    await user.keyboard('{Escape}')
    expect(underlying).toHaveBeenCalledTimes(1)
  })

  it('renders the bubble in a portal that inherits the theme', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <div className="motet" data-mt-theme="paper">
        <Tooltip content="Tip" side="bottom">
          <button type="button">A</button>
        </Tooltip>
      </div>,
    )
    await user.tab()
    const bubble = await screen.findByRole('tooltip')
    expect(container.contains(bubble)).toBe(false)
    expect(bubble.closest('.motet')).toHaveAttribute('data-mt-theme', 'paper')
  })

  it('renders an optional shortcut and merges className on the wrapper', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <Tooltip content="Search" shortcut="⌘K" className="custom-x">
        <button type="button">A</button>
      </Tooltip>,
    )
    expect(container.firstElementChild?.classList.contains('custom-x')).toBe(true)
    await user.tab()
    expect(await screen.findByText('⌘K')).toBeInTheDocument()
  })

  it('falls back to describing the wrapper for non-element children', async () => {
    const user = userEvent.setup()
    function Host() {
      const [n] = useState('text')
      return <Tooltip content="Tip">{n}</Tooltip>
    }
    const { container } = render(<Host />)
    await user.hover(container.firstElementChild as HTMLElement)
    const bubble = await screen.findByRole('tooltip')
    expect(container.firstElementChild).toHaveAttribute('aria-describedby', bubble.id)
  })
})
