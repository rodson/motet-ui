import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Toast } from '@/components/foundation/toast'
import { PAINT_TOP } from '@/lib/layer-stack'

describe('Toast', () => {
  it('renders nothing visible when closed', async () => {
    render(<Toast open={false} message="Saved" />)
    await new Promise((r) => setTimeout(r, 10))
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it('renders a polite status through the portal when open', async () => {
    render(<Toast open message="Saved" />)
    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent('Saved')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status.closest('[data-motet-portal]')).not.toBeNull()
  })

  it('paints at PAINT_TOP without registering in the paint stack', async () => {
    render(<Toast open message="Saved" />)
    const wrapper = (await screen.findByRole('status')).parentElement as HTMLElement
    expect(wrapper.style.zIndex).toBe(String(PAINT_TOP))
  })

  it('inherits the surrounding theme', async () => {
    render(
      <div className="motet" data-mt-theme="paper">
        <Toast open message="Saved" />
      </div>,
    )
    const status = await screen.findByRole('status')
    expect(status.closest('[data-motet-portal]')).toHaveAttribute('data-mt-theme', 'paper')
  })

  it('fires onAction and sets no timers', async () => {
    const onAction = vi.fn()
    const spy = vi.spyOn(globalThis, 'setTimeout')
    render(<Toast open message="Deleted" actionLabel="Undo" onAction={onAction} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }))
    expect(onAction).toHaveBeenCalledOnce()
    const toastTimers = spy.mock.calls.filter(([, ms]) => ms === 3000 || ms === 2000 || ms === 5000)
    expect(toastTimers).toHaveLength(0)
    spy.mockRestore()
  })

  it('renders no action button without actionLabel', async () => {
    render(<Toast open message="Saved" />)
    await screen.findByRole('status')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('renders a custom icon', async () => {
    render(<Toast open message="Hi" icon={<i data-testid="ic" />} />)
    expect(await screen.findByTestId('ic')).toBeInTheDocument()
  })

  it('has no a11y violations', async () => {
    const { baseElement } = render(<Toast open message="Saved" actionLabel="Undo" />)
    await screen.findByRole('status')
    expect(await axe(baseElement)).toHaveNoViolations()
  })
})
