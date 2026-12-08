import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

const autoUpdateStops = vi.hoisted(() => [] as Array<ReturnType<typeof vi.fn>>)
vi.mock('@floating-ui/react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@floating-ui/react-dom')>()
  return {
    ...actual,
    autoUpdate: (...args: Parameters<typeof actual.autoUpdate>) => {
      const stop = vi.fn(actual.autoUpdate(...args))
      autoUpdateStops.push(stop)
      return stop
    },
  }
})

import { Modal } from '@/components/console/modal'
import { useFocusTrap } from '@/lib/focus-trap'
import { usePosition } from '@/lib/position'
import { useEscape } from '@/lib/use-escape'
import { useOutsideClick } from '@/lib/use-outside-click'
import { useRovingIndex } from '@/lib/use-roving-index'

function TrapHarness() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(open, ref)
  return (
    <div>
      <button onClick={() => setOpen(true)}>open</button>
      <button onClick={() => setOpen(false)}>outside-close</button>
      {open && (
        <div ref={ref}>
          <button>first</button>
          <button>last</button>
        </div>
      )}
    </div>
  )
}

describe('useFocusTrap', () => {
  it('moves focus in, cycles Tab at the edges, and restores focus on close', async () => {
    render(<TrapHarness />)
    const opener = screen.getByText('open')
    opener.focus()
    fireEvent.click(opener)
    await waitFor(() => expect(screen.getByText('first')).toHaveFocus())

    screen.getByText('last').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByText('first')).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true })
    expect(screen.getByText('last')).toHaveFocus()

    fireEvent.click(screen.getByText('outside-close'))
    await waitFor(() => expect(opener).toHaveFocus())
  })
})

describe('useEscape', () => {
  it('calls the handler once per Escape press, only when active', () => {
    const onEscape = vi.fn()
    const { rerender } = renderHook(({ active }) => useEscape(active, onEscape), {
      initialProps: { active: false },
    })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onEscape).not.toHaveBeenCalled()

    rerender({ active: true })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onEscape).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onEscape).toHaveBeenCalledTimes(2)
  })
})

describe('useOutsideClick', () => {
  it('fires for presses outside the ref only', () => {
    const onOutside = vi.fn()
    function Harness() {
      const ref = useRef<HTMLDivElement>(null)
      useOutsideClick(ref, onOutside, true)
      return (
        <div>
          <div ref={ref}>
            <button>inside</button>
          </div>
          <button>outside</button>
        </div>
      )
    }
    render(<Harness />)
    fireEvent.mouseDown(screen.getByText('inside'))
    expect(onOutside).not.toHaveBeenCalled()
    fireEvent.mouseDown(screen.getByText('outside'))
    expect(onOutside).toHaveBeenCalledTimes(1)
  })
})

describe('useRovingIndex', () => {
  function Harness({ count = 3 }: { count?: number }) {
    const [index, setIndex] = useState(0)
    const { getItemProps } = useRovingIndex({
      count,
      activeIndex: index,
      onActiveIndexChange: setIndex,
    })
    return (
      <div>
        {Array.from({ length: count }, (_, i) => (
          <button key={i} {...getItemProps(i)}>
            item{i}
          </button>
        ))}
      </div>
    )
  }
  const key = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k })

  it('sets tabIndex 0 on only the active item', () => {
    render(<Harness />)
    expect(screen.getByText('item0')).toHaveAttribute('tabindex', '0')
    expect(screen.getByText('item1')).toHaveAttribute('tabindex', '-1')
    expect(screen.getByText('item2')).toHaveAttribute('tabindex', '-1')
  })

  it('moves with arrows (wrapping) and Home/End, and focuses the item', () => {
    render(<Harness />)
    screen.getByText('item0').focus()

    key('ArrowRight')
    expect(screen.getByText('item1')).toHaveFocus()
    expect(screen.getByText('item1')).toHaveAttribute('tabindex', '0')
    expect(screen.getByText('item0')).toHaveAttribute('tabindex', '-1')

    key('ArrowDown')
    expect(screen.getByText('item2')).toHaveFocus()
    key('ArrowDown')
    expect(screen.getByText('item0')).toHaveFocus()
    key('ArrowLeft')
    expect(screen.getByText('item2')).toHaveFocus()
    key('ArrowUp')
    expect(screen.getByText('item1')).toHaveFocus()
    key('Home')
    expect(screen.getByText('item0')).toHaveFocus()
    key('End')
    expect(screen.getByText('item2')).toHaveFocus()
    expect(screen.getByText('item2')).toHaveAttribute('tabindex', '0')
  })

  it('makes an item active when it receives focus', () => {
    render(<Harness />)
    act(() => screen.getByText('item2').focus())
    expect(screen.getByText('item2')).toHaveAttribute('tabindex', '0')
  })
})

describe('usePosition', () => {
  const rect = (left: number, top: number, width: number, height: number) =>
    ({
      x: left,
      y: top,
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      toJSON: () => ({}),
    }) as DOMRect

  function Harness({ offset = 8 }: { offset?: number }) {
    const ref = useRef<HTMLButtonElement>(null)
    const floatingRef = useRef<HTMLDivElement>(null)
    const { floatingStyles } = usePosition(ref, floatingRef, { placement: 'bottom-start', offset })
    return (
      <div>
        <button ref={ref} data-testid="anchor">
          anchor
        </button>
        <div ref={floatingRef} data-testid="floating" style={floatingStyles}>
          floating
        </div>
      </div>
    )
  }

  it('places the floating element below the anchor with absolute positioning', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.dataset.testid === 'anchor' ? rect(100, 50, 80, 20) : rect(0, 0, 0, 0)
    })
    // jsdom reports a 0x0 viewport, which would make flip/shift move the element.
    const root = document.documentElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 1024 })
    Object.defineProperty(root, 'clientHeight', { configurable: true, value: 768 })
    try {
      render(<Harness />)
      // x = anchor.left, y = anchor.bottom (50 + 20) + offset (8)
      await waitFor(() =>
        expect(screen.getByTestId('floating').style.transform).toBe('translate(100px, 78px)'),
      )
      expect(screen.getByTestId('floating').style.position).toBe('absolute')
    } finally {
      spy.mockRestore()
      delete (root as { clientWidth?: number }).clientWidth
      delete (root as { clientHeight?: number }).clientHeight
    }
  })

  it('stops autoUpdate on unmount', async () => {
    const { unmount } = render(<Harness />)
    await waitFor(() => expect(autoUpdateStops.length).toBeGreaterThan(0))
    const stop = autoUpdateStops[autoUpdateStops.length - 1]!
    expect(stop).not.toHaveBeenCalled()
    unmount()
    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('returns absolute styles before the refs are set', () => {
    const { result } = renderHook(() =>
      usePosition({ current: null }, { current: null }, { placement: 'top' }),
    )
    expect(result.current.floatingStyles.position).toBe('absolute')
  })
})

describe('stacked layers', () => {
  it('lets only the top-most layer handle Escape', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    renderHook(() => useEscape(true, outer))
    const innerHook = renderHook(() => useEscape(true, inner))

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()

    innerHook.unmount()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(outer).toHaveBeenCalledTimes(1)
    expect(inner).toHaveBeenCalledTimes(1)
  })

  it('ignores an Escape that was already prevented', () => {
    const onEscape = vi.fn()
    renderHook(() => useEscape(true, onEscape))
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    event.preventDefault()
    document.dispatchEvent(event)
    expect(onEscape).not.toHaveBeenCalled()
  })

  function Nested() {
    const [drawer, setDrawer] = useState(true)
    const [modal, setModal] = useState(false)
    const drawerRef = useRef<HTMLDivElement>(null)
    const modalRef = useRef<HTMLDivElement>(null)
    useFocusTrap(drawer, drawerRef)
    useFocusTrap(modal, modalRef)
    return (
      <div>
        {drawer && (
          <div ref={drawerRef}>
            <button onClick={() => setModal(true)}>drawer-a</button>
            <button>drawer-b</button>
          </div>
        )}
        {modal && (
          <div ref={modalRef}>
            <button onClick={() => setModal(false)}>modal-a</button>
            <button>modal-b</button>
          </div>
        )}
        <button onClick={() => setDrawer(false)}>remove-drawer</button>
      </div>
    )
  }

  it('lets only the inner of two nested focus traps handle Tab, then hands back', async () => {
    render(<Nested />)
    await waitFor(() => expect(screen.getByText('drawer-a')).toHaveFocus())
    fireEvent.click(screen.getByText('drawer-a'))
    await waitFor(() => expect(screen.getByText('modal-a')).toHaveFocus())

    screen.getByText('modal-b').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByText('modal-a')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true })
    expect(screen.getByText('modal-b')).toHaveFocus()

    // Close the modal from inside: focus goes back to the drawer and its trap resumes.
    fireEvent.click(screen.getByText('modal-a'))
    await waitFor(() => expect(screen.getByText('drawer-a')).toHaveFocus())
    screen.getByText('drawer-b').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByText('drawer-a')).toHaveFocus()
  })

  it('does not restore focus onto an element that was removed meanwhile', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      const [showOpener, setShowOpener] = useState(true)
      const ref = useRef<HTMLDivElement>(null)
      useFocusTrap(open, ref)
      return (
        <div>
          {showOpener && <button onClick={() => setOpen(true)}>opener</button>}
          <button
            onClick={() => {
              setShowOpener(false)
              setOpen(false)
            }}
          >
            close
          </button>
          {open && (
            <div ref={ref}>
              <button>inner</button>
            </div>
          )}
        </div>
      )
    }
    render(<Harness />)
    const opener = screen.getByText('opener')
    opener.focus()
    fireEvent.click(opener)
    await waitFor(() => expect(screen.getByText('inner')).toHaveFocus())

    // jsdom's focus() on a detached node is a no-op, so spy to prove the guard.
    const focusSpy = vi.spyOn(opener, 'focus')
    expect(() => fireEvent.click(screen.getByText('close'))).not.toThrow()
    await waitFor(() => expect(screen.queryByText('inner')).toBeNull())
    expect(opener.isConnected).toBe(false)
    expect(focusSpy).not.toHaveBeenCalled()
    expect(document.activeElement).not.toBe(opener)
    expect(document.activeElement?.isConnected).toBe(true)
  })

  function Overlay({
    name,
    escapeFirst,
    onEscape,
    children,
  }: {
    name: string
    escapeFirst: boolean
    onEscape: () => void
    children?: React.ReactNode
  }) {
    const ref = useRef<HTMLDivElement>(null)
    // `escapeFirst` is fixed for a mount; the tests run both hook orders to prove neither
    // order matters. The branch is the point of the fixture, so rules-of-hooks does not apply.
    /* eslint-disable react-hooks/rules-of-hooks */
    if (escapeFirst) {
      useEscape(true, onEscape)
      useFocusTrap(true, ref)
    } else {
      useFocusTrap(true, ref)
      useEscape(true, onEscape)
    }
    /* eslint-enable react-hooks/rules-of-hooks */
    return (
      <div ref={ref}>
        <button>{name}-a</button>
        <button>{name}-b</button>
        {children}
      </div>
    )
  }

  it.each([true, false])('works with both hooks in one component (escapeFirst=%s)', async (escapeFirst) => {
    const onEscape = vi.fn()
    render(<Overlay name="o" escapeFirst={escapeFirst} onEscape={onEscape} />)
    await waitFor(() => expect(screen.getByText('o-a')).toHaveFocus())
    screen.getByText('o-b').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByText('o-a')).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onEscape).toHaveBeenCalledTimes(1)
  })

  it.each([true, false])('routes keys to the inner of two stacked overlays (escapeFirst=%s)', async (escapeFirst) => {
    const outerEsc = vi.fn()
    const innerEsc = vi.fn()
    function App({ inner }: { inner: boolean }) {
      return (
        <Overlay name="outer" escapeFirst={escapeFirst} onEscape={outerEsc}>
          {inner && <InnerHost />}
        </Overlay>
      )
    }
    function InnerHost() {
      return <Overlay name="inner" escapeFirst={escapeFirst} onEscape={innerEsc} />
    }
    const { rerender } = render(<App inner={false} />)
    await waitFor(() => expect(screen.getByText('outer-a')).toHaveFocus())
    rerender(<App inner />)
    await waitFor(() => expect(screen.getByText('inner-a')).toHaveFocus())

    screen.getByText('inner-b').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByText('inner-a')).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(innerEsc).toHaveBeenCalledTimes(1)
    expect(outerEsc).not.toHaveBeenCalled()

    rerender(<App inner={false} />)
    await waitFor(() => expect(screen.queryByText('inner-a')).toBeNull())
    screen.getByText('outer-b').focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.getByText('outer-a')).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(outerEsc).toHaveBeenCalledTimes(1)
    expect(innerEsc).toHaveBeenCalledTimes(1)
  })
})

function AutoFocusModalHarness() {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button onClick={() => setOpen(true)}>open-modal</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Dialog">
        <input aria-label="name" autoFocus />
      </Modal>
    </div>
  )
}

describe('Modal focus return with an autoFocus field', () => {
  it('returns focus to the trigger, not <body>, after closing', async () => {
    render(<AutoFocusModalHarness />)
    const opener = screen.getByText('open-modal')
    opener.focus()
    fireEvent.click(opener)
    await waitFor(() => expect(screen.getByLabelText('name')).toHaveFocus())

    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByLabelText('name')).toBeNull())
    expect(opener).toHaveFocus()
  })
})
