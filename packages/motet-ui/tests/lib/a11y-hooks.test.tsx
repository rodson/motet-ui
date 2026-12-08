import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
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
  it('produces absolute, transformed floating styles', async () => {
    function Harness() {
      const ref = useRef<HTMLButtonElement>(null)
      const floatingRef = useRef<HTMLDivElement>(null)
      const { floatingStyles } = usePosition(ref, floatingRef, {
        placement: 'bottom-start',
        offset: 8,
      })
      return (
        <div>
          <button ref={ref}>anchor</button>
          <div ref={floatingRef} data-testid="floating" style={floatingStyles}>
            floating
          </div>
        </div>
      )
    }
    render(<Harness />)
    await waitFor(() => {
      const style = screen.getByTestId('floating').style
      expect(style.position).toBe('absolute')
      expect(style.transform).not.toBe('')
    })
  })

  it('returns floatingStyles from renderHook with position absolute', async () => {
    const { result } = renderHook(() =>
      usePosition({ current: null }, { current: null }, { placement: 'top' }),
    )
    await act(async () => {})
    expect(result.current.floatingStyles.position).toBe('absolute')
  })
})
