import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Conversation } from '@/components/ai/conversation'
import { MotetProvider } from '@/components/foundation/provider'

type Box = HTMLDivElement & { scrollHeight: number; clientHeight: number; scrollTop: number }

/** jsdom has no layout, so give the container the scroll geometry a browser would. */
function measure(el: HTMLElement): Box {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, writable: true, value: 1000 })
  Object.defineProperty(el, 'clientHeight', { configurable: true, writable: true, value: 400 })
  Object.defineProperty(el, 'scrollTop', { configurable: true, writable: true, value: 0 })
  return el as Box
}

/** The reader scrolls the container. */
function scroll(el: Box, top: number) {
  el.scrollTop = top
  fireEvent.scroll(el)
}

const BUTTON = { name: 'Scroll to bottom' }

describe('Conversation', () => {
  it('renders children inside a log', () => {
    const { container } = render(
      <Conversation aria-label="Messages" className="extra" data-x="1">
        <p>Hello</p>
      </Conversation>,
    )

    const log = screen.getByRole('log', { name: 'Messages' })
    expect(container.firstElementChild).toBe(log)
    expect(log).toHaveClass('extra')
    expect(log).toHaveAttribute('data-x', '1')
    expect(log.className).toContain('overflow-y-auto')
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })

  it('preserves a host data-slot', () => {
    const { container } = render(
      <Conversation data-slot="host-thread" aria-label="Messages"><p>Hello</p></Conversation>,
    )
    const log = screen.getByRole('log', { name: 'Messages' })
    expect(log).toHaveAttribute('data-slot', 'host-thread')
    expect(container.querySelector('[data-slot="conversation"]')).toBeNull()
  })

  it('sticky button is outside the log live region', async () => {
    const { container } = render(
      <Conversation aria-label="Messages"><p>Hello</p></Conversation>,
    )
    const log = screen.getByRole('log')
    const el = measure(log)
    // A stable row opts out of live announcements: showing/hiding the button
    // never reads as a new log entry.
    const quiet = log.querySelector('[aria-live="off"]')
    expect(quiet).not.toBeNull()
    expect(quiet).toHaveClass('pointer-events-none')
    expect(screen.queryByRole('button', BUTTON)).toBeNull()

    scroll(el, 100)
    const button = screen.getByRole('button', BUTTON)
    expect(quiet).toContainElement(button)
    expect(button.closest('[aria-live]')).toBe(quiet)
    expect(button).toHaveAttribute('type', 'button')
    expect(button.className).toContain('focus-visible:ring-2')
    expect(await axe(container)).toHaveNoViolations()

    // The row itself is never inserted or removed, only the button inside it.
    scroll(el, 590)
    expect(log.querySelector('[aria-live="off"]')).toBe(quiet)
    expect(screen.queryByRole('button', BUTTON)).toBeNull()
  })

  it('shows Scroll to bottom only when not stuck', () => {
    render(<Conversation><p>Hello</p></Conversation>)
    const el = measure(screen.getByRole('log'))

    expect(screen.queryByRole('button', BUTTON)).toBeNull()
    scroll(el, 100) // 500px from the bottom: the reader scrolled up
    const button = screen.getByRole('button', BUTTON)
    expect(button).toHaveAttribute('type', 'button')
    expect(button.className).toContain('focus-visible:ring-2')
    scroll(el, 590) // 10px from the bottom: within the default 48px threshold
    expect(screen.queryByRole('button', BUTTON)).toBeNull()
  })

  it('uses provider labels for the follow button', () => {
    const first = render(
      <MotetProvider labels={{ scrollToBottom: '回到底部' }}>
        <Conversation><p>Hello</p></Conversation>
      </MotetProvider>,
    )
    scroll(measure(screen.getByRole('log')), 100)
    expect(screen.getByRole('button', { name: '回到底部' })).toBeInTheDocument()
    first.unmount()

    // A non-string provider label keeps the English aria-label.
    const nonString = render(
      <MotetProvider labels={{ scrollToBottom: <strong>回到底部</strong> }}>
        <Conversation><p>Hello</p></Conversation>
      </MotetProvider>,
    )
    scroll(measure(screen.getByRole('log')), 100)
    expect(screen.getByRole('button', BUTTON)).toBeInTheDocument()
    nonString.unmount()

    // A partial labels object leaves the English default intact.
    render(
      <MotetProvider labels={{ menu: '操作菜单' }}>
        <Conversation><p>Hello</p></Conversation>
      </MotetProvider>,
    )
    scroll(measure(screen.getByRole('log')), 100)
    expect(screen.getByRole('button', BUTTON)).toBeInTheDocument()
  })

  it('follows on click', async () => {
    const user = userEvent.setup()
    render(<Conversation><p>Hello</p></Conversation>)
    const el = measure(screen.getByRole('log'))
    scroll(el, 100)
    el.scrollHeight = 1200 // new content arrived while the reader was away

    await user.click(screen.getByRole('button', BUTTON))
    expect(el.scrollTop).toBe(1200)
    expect(screen.queryByRole('button', BUTTON)).toBeNull()
  })

  it('passes deps and threshold to the sticky hook', () => {
    function Harness({ step, stickThreshold }: { step: number; stickThreshold?: number }) {
      return (
        <Conversation deps={[step]} stickThreshold={stickThreshold}>
          <p>{`Turn ${step}`}</p>
        </Conversation>
      )
    }

    // Default 48: 40px from the bottom is still stuck, so a new dep follows.
    const a = render(<Harness step={0} />)
    const first = measure(a.container.firstElementChild as HTMLElement)
    scroll(first, 560)
    first.scrollHeight = 1200
    a.rerender(<Harness step={1} />)
    expect(first.scrollTop).toBe(1200)
    a.unmount()

    // Custom 10: the same 40px gap is not stuck, so the dep no longer follows.
    const b = render(<Harness step={0} stickThreshold={10} />)
    const second = measure(b.container.firstElementChild as HTMLElement)
    scroll(second, 560)
    second.scrollHeight = 1200
    b.rerender(<Harness step={1} stickThreshold={10} />)
    expect(second.scrollTop).toBe(560)
  })

  it('does not pull the reader back when content grows after scrolling up', () => {
    function Harness({ step }: { step: number }) {
      return <Conversation deps={[step]}><p>{`Turn ${step}`}</p></Conversation>
    }
    const utils = render(<Harness step={0} />)
    const el = measure(screen.getByRole('log'))
    scroll(el, 100)

    el.scrollHeight = 1200
    utils.rerender(<Harness step={1} />)
    expect(el.scrollTop).toBe(100)
    expect(screen.getByRole('button', BUTTON)).toBeInTheDocument()
  })

  it('renders on the server without window', () => {
    const spy = vi.spyOn(document, 'querySelector')
    vi.stubGlobal('window', undefined)
    try {
      const html = renderToString(
        <Conversation aria-label="Messages"><p>Hello</p></Conversation>,
      )
      expect(html).toContain('role="log"')
      expect(html).toContain('Hello')
      expect(spy).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
      spy.mockRestore()
    }
  })

  it('has no a11y violations', async () => {
    const { container } = render(
      <Conversation aria-label="Messages"><p>Hello</p></Conversation>,
    )
    expect(await axe(container)).toHaveNoViolations()

    scroll(measure(screen.getByRole('log')), 100)
    expect(screen.getByRole('button', BUTTON)).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
