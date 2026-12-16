import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from '@/components/console/modal'
import { SlideOverDrawer } from '@/components/console/slide-over-drawer'
import { MetricCard } from '@/components/console/metric-card'
import { UsageQuotaBar } from '@/components/console/usage-quota-bar'
import { AlertBanner } from '@/components/console/alert-banner'
import { Select } from '@/components/console/select'

describe('MetricCard', () => {
  it('renders label, value, caption and icon', () => {
    render(<MetricCard label="Requests" value="12,840" caption="last 7 days" icon={<i data-testid="ic" />} />)
    expect(screen.getByText('Requests')).toBeInTheDocument()
    expect(screen.getByText('12,840')).toBeInTheDocument()
    expect(screen.getByText('last 7 days')).toBeInTheDocument()
    expect(screen.getByTestId('ic')).toBeInTheDocument()
  })

  it('defaults delta tone from direction and lets tone override it', () => {
    const { rerender } = render(<MetricCard label="L" value="1" delta={{ value: '4%', direction: 'up' }} />)
    expect(screen.getByText('4%').parentElement).toHaveClass('text-[var(--mt-status-success)]')
    rerender(<MetricCard label="L" value="1" delta={{ value: '4%', direction: 'down' }} />)
    expect(screen.getByText('4%').parentElement).toHaveClass('text-[var(--mt-status-danger)]')
    rerender(<MetricCard label="L" value="1" delta={{ value: '4%', direction: 'down', tone: 'success' }} />)
    expect(screen.getByText('4%').parentElement).toHaveClass('text-[var(--mt-status-success)]')
  })

  it('exposes the delta direction to assistive tech', () => {
    render(<MetricCard label="L" value="1" delta={{ value: '4%', direction: 'down' }} />)
    expect(screen.getByText('Down')).toBeInTheDocument()
  })

  it('hides the decorative bars', () => {
    const { container } = render(<MetricCard label="L" value="1" bars={[10, 50, 90]} />)
    const bars = container.querySelector('[aria-hidden="true"]')
    expect(bars).not.toBeNull()
    expect(bars!.children).toHaveLength(3)
  })

  it('merges className, forwards ref and rest props on the root', () => {
    const ref = createRef<HTMLDivElement>()
    render(<MetricCard ref={ref} label="L" value="1" className="p-10" data-testid="root" />)
    const root = screen.getByTestId('root')
    expect(ref.current).toBe(root)
    expect(root).toHaveClass('p-10')
    expect(root).not.toHaveClass('p-4')
  })
})

describe('UsageQuotaBar', () => {
  it('is a progressbar with the compact aria-valuetext', () => {
    render(<UsageQuotaBar label="Tokens" used={1_200_000} limit={5_000_000} unit="tokens" />)
    const bar = screen.getByRole('progressbar', { name: 'Tokens' })
    expect(bar).toHaveAttribute('aria-valuetext', '1.2M of 5M tokens')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(bar).toHaveAttribute('aria-valuenow', '24')
  })

  it('omits the unit from the valuetext when none is given', () => {
    render(<UsageQuotaBar label="Seats" used={3} limit={10} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '3 of 10')
  })

  it('clamps the percentage and survives a zero limit', () => {
    const { rerender } = render(<UsageQuotaBar label="Q" used={20} limit={10} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    rerender(<UsageQuotaBar label="Q" used={5} limit={0} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
    rerender(<UsageQuotaBar label="Q" used={-5} limit={10} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })

  it('switches the fill colour at the warning and danger thresholds', () => {
    const fill = () => screen.getByRole('progressbar').firstElementChild
    const { rerender } = render(<UsageQuotaBar label="Q" used={50} limit={100} />)
    expect(fill()).toHaveClass('bg-[var(--mt-accent-solid)]')
    rerender(<UsageQuotaBar label="Q" used={75} limit={100} />)
    expect(fill()).toHaveClass('bg-[var(--mt-status-warning)]')
    rerender(<UsageQuotaBar label="Q" used={90} limit={100} />)
    expect(fill()).toHaveClass('bg-[var(--mt-status-danger)]')
  })

  it('uses a custom formatter for labels and valuetext, and shows meta', () => {
    render(
      <UsageQuotaBar label="Spend" used={5} limit={20} formatValue={(n) => `$${n}`} meta="Resets monthly" />,
    )
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '$5 of $20')
    expect(screen.getByText('Resets monthly')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()
  })

  it('merges className on the root', () => {
    render(<UsageQuotaBar label="Q" used={1} limit={2} className="p-10" data-testid="root" />)
    expect(screen.getByTestId('root')).toHaveClass('p-10')
  })
})

describe('AlertBanner', () => {
  it('uses role=alert for warning and danger, status otherwise', () => {
    const { rerender } = render(<AlertBanner title="T" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    rerender(<AlertBanner tone="success" title="T" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    rerender(<AlertBanner tone="warning" title="T" />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    rerender(<AlertBanner tone="danger" title="T" />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('renders title, description and action', () => {
    render(<AlertBanner title="Heads up" description="Details" action={<button>Fix</button>} />)
    expect(screen.getByText('Heads up')).toBeInTheDocument()
    expect(screen.getByText('Details')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fix' })).toBeInTheDocument()
  })

  it('shows a named dismiss button only when dismissible', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    const { rerender } = render(<AlertBanner title="T" onDismiss={onDismiss} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<AlertBanner title="T" dismissible onDismiss={onDismiss} />)
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('merges className and rest props on the root', () => {
    render(<AlertBanner title="T" className="p-10" data-testid="root" />)
    expect(screen.getByTestId('root')).toHaveClass('p-10')
  })

  it('has no axe violations', async () => {
    const { container } = render(<AlertBanner tone="danger" title="T" description="D" dismissible />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

function ModalHarness({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        open modal
      </button>
      <Modal
        open={open}
        onClose={() => {
          onClose?.()
          setOpen(false)
        }}
        title="Rename project"
        description="Pick a new name."
        footer={<button type="button">Save</button>}
      >
        <input aria-label="Name" />
      </Modal>
    </div>
  )
}

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(<Modal open={false} onClose={() => {}} title="T">x</Modal>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('is a modal dialog labelled and described by real elements', async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)
    await user.click(screen.getByRole('button', { name: 'open modal' }))
    const dialog = await screen.findByRole('dialog', { name: 'Rename project' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    const labelId = dialog.getAttribute('aria-labelledby')!
    const descId = dialog.getAttribute('aria-describedby')!
    expect(document.getElementById(labelId)).toHaveTextContent('Rename project')
    expect(document.getElementById(descId)).toHaveTextContent('Pick a new name.')
  })

  it('omits aria-describedby without a description', async () => {
    render(<Modal open onClose={() => {}} title="T">x</Modal>)
    expect(await screen.findByRole('dialog')).not.toHaveAttribute('aria-describedby')
  })

  it('moves focus in, traps Tab in both directions', async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)
    await user.click(screen.getByRole('button', { name: 'open modal' }))
    await screen.findByRole('dialog')
    const close = screen.getByRole('button', { name: 'Close dialog' })
    const input = screen.getByRole('textbox', { name: 'Name' })
    const save = screen.getByRole('button', { name: 'Save' })
    await waitFor(() => expect(close).toHaveFocus())
    await user.tab()
    expect(input).toHaveFocus()
    await user.tab()
    expect(save).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(save).toHaveFocus()
  })

  it('closes on Escape and restores focus to the trigger', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<ModalHarness onClose={onClose} />)
    const trigger = screen.getByRole('button', { name: 'open modal' })
    await user.click(trigger)
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(trigger).toHaveFocus()
  })

  it('lets a Select popup inside it handle Escape first, then closes itself', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="T">
        <Select
          label="Region"
          options={[
            { value: 'eu', label: 'Europe' },
            { value: 'us', label: 'United States' },
          ]}
        />
      </Modal>,
    )
    await screen.findByRole('dialog')
    const trigger = screen.getByRole('button', { name: /Region/ })
    await user.click(trigger)
    expect(await screen.findByRole('listbox')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('keeps keyboard selection working in a Select popup portaled out of the trapped panel', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onChange = vi.fn()
    render(
      <Modal open onClose={onClose} title="T">
        <Select
          label="Region"
          onChange={onChange}
          options={[
            { value: 'eu', label: 'Europe' },
            { value: 'us', label: 'United States' },
          ]}
        />
      </Modal>,
    )
    await screen.findByRole('dialog')
    await user.click(screen.getByRole('button', { name: /Region/ }))
    const listbox = await screen.findByRole('listbox')
    await waitFor(() => expect(listbox).toHaveFocus())
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('us')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes from the close button and the backdrop, but not from the panel', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="T">body</Modal>)
    const dialog = await screen.findByRole('dialog')
    await user.click(dialog)
    expect(onClose).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Close dialog' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    await user.pointer({ keys: '[MouseLeft]', target: dialog.parentElement! })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('merges className onto the dialog and applies the size', async () => {
    render(<Modal open onClose={() => {}} title="T" size="lg" className="p-10" data-testid="panel">x</Modal>)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAttribute('data-testid', 'panel')
    expect(dialog).toHaveClass('p-10', 'max-w-xl')
  })

  it('has no axe violations', async () => {
    render(
      <Modal open onClose={() => {}} title="T" description="D" footer={<button>Ok</button>}>
        <p>Body</p>
      </Modal>,
    )
    const dialog = await screen.findByRole('dialog')
    expect(await axe(dialog)).toHaveNoViolations()
  })
})

describe('SlideOverDrawer', () => {
  it('renders nothing while closed', () => {
    render(<SlideOverDrawer open={false} onClose={() => {}} title="T">x</SlideOverDrawer>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('is a labelled modal dialog with subtitle, badge and footer', async () => {
    render(
      <SlideOverDrawer
        open
        onClose={() => {}}
        title="Request"
        subtitle="req_123"
        headerBadge={<span>200</span>}
        footer={<button>Retry</button>}
      >
        body
      </SlideOverDrawer>,
    )
    const dialog = await screen.findByRole('dialog', { name: 'Request' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(document.getElementById(dialog.getAttribute('aria-describedby')!)).toHaveTextContent('req_123')
    expect(screen.getByText('200')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('traps focus, closes on Escape and restores focus', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>open drawer</button>
          <SlideOverDrawer open={open} onClose={() => setOpen(false)} title="T" footer={<button>Act</button>}>
            <a href="#x">link</a>
          </SlideOverDrawer>
        </>
      )
    }
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'open drawer' })
    await user.click(trigger)
    await screen.findByRole('dialog')
    const close = screen.getByRole('button', { name: 'Close drawer' })
    await waitFor(() => expect(close).toHaveFocus())
    await user.tab()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Act' })).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(trigger).toHaveFocus()
  })

  it('closes on backdrop mousedown only', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<SlideOverDrawer open onClose={onClose} title="T">x</SlideOverDrawer>)
    const dialog = await screen.findByRole('dialog')
    await user.click(dialog)
    expect(onClose).not.toHaveBeenCalled()
    await user.pointer({ keys: '[MouseLeft]', target: dialog.parentElement! })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('merges className onto the panel and applies the width', async () => {
    render(<SlideOverDrawer open onClose={() => {}} title="T" width="lg" className="p-10">x</SlideOverDrawer>)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveClass('p-10', 'max-w-xl')
  })

  it('anchors a left-side drawer to the left edge', async () => {
    render(<SlideOverDrawer open onClose={() => {}} title="History" side="left">nav</SlideOverDrawer>)
    const dialog = await screen.findByRole('dialog', { name: 'History' })
    expect(dialog.parentElement).toHaveClass('justify-start')
    expect(dialog.parentElement).not.toHaveClass('justify-end')
    expect(dialog).toHaveClass('border-r')
    expect(dialog).not.toHaveClass('border-l')
  })

  it('keeps a headerless drawer named, focusable and closable with Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <SlideOverDrawer open onClose={onClose} title="Conversation history" side="left" hideHeader>
        <button>New chat</button>
      </SlideOverDrawer>,
    )
    const dialog = await screen.findByRole('dialog', { name: 'Conversation history' })
    expect(dialog).toHaveAttribute('aria-label', 'Conversation history')
    expect(screen.queryByRole('button', { name: 'Close drawer' })).toBeNull()
    expect(dialog.firstElementChild).not.toHaveClass('px-5')
    await waitFor(() => expect(screen.getByRole('button', { name: 'New chat' })).toHaveFocus())
    expect(await axe(dialog)).toHaveNoViolations()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('lets the host style the portalled backdrop', async () => {
    render(<SlideOverDrawer open onClose={() => {}} title="T" backdropClassName="md:hidden">x</SlideOverDrawer>)
    const backdrop = (await screen.findByRole('dialog')).parentElement
    expect(backdrop).toHaveClass('md:hidden')
    expect(backdrop).toHaveClass('bg-black/55')
  })

  it('has no axe violations', async () => {
    render(<SlideOverDrawer open onClose={() => {}} title="T" subtitle="S">x</SlideOverDrawer>)
    expect(await axe(await screen.findByRole('dialog'))).toHaveNoViolations()
  })
})
