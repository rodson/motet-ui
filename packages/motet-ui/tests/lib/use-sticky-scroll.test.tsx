import { act, fireEvent, render, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useStickyScroll } from '@/lib/use-sticky-scroll'

type Api = ReturnType<typeof useStickyScroll<HTMLDivElement>>
type Metrics = { scrollHeight: number; clientHeight: number; scrollTop: number }
type Box = HTMLDivElement & Metrics

const TALL: Metrics = { scrollHeight: 1000, clientHeight: 400, scrollTop: 600 }

/** jsdom has no layout, so give the element the scroll geometry a browser would. */
function measure(el: HTMLElement, metrics: Metrics = TALL): Box {
  for (const [key, value] of Object.entries(metrics)) {
    Object.defineProperty(el, key, { configurable: true, writable: true, value })
  }
  return el as Box
}

/** Model the browser more closely: a `scrollTop` write clamps to the scroll range. */
function clampScrollTop(el: Box) {
  let top = el.scrollTop
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      top = Math.max(0, Math.min(value, el.scrollHeight - el.clientHeight))
    },
  })
}

/** The reader scrolls the container. */
function scroll(el: Box, top: number) {
  el.scrollTop = top
  fireEvent.scroll(el)
}

function setup(options?: { threshold?: number }, metrics = TALL) {
  let api!: Api
  function Harness() {
    api = useStickyScroll<HTMLDivElement>(options)
    return <div data-testid="box" ref={api.ref} />
  }
  const utils = render(<Harness />)
  const el = measure(utils.getByTestId('box'), metrics)
  const scrollTo = (top: number) => scroll(el, top)
  return { api: () => api, el, scrollTo }
}

interface ThreadProps {
  threshold?: number
  /** Key of the container, as a host keys its thread by chat id. */
  chat?: string
  /** Whether the container is rendered at all. */
  open?: boolean
}

/** A host whose container can mount late, be replaced, or take a new threshold. */
function mountThread(initial: ThreadProps = {}) {
  let api!: Api
  function Thread({ threshold, chat = 'a', open = true }: ThreadProps) {
    api = useStickyScroll<HTMLDivElement>({ threshold })
    return open ? <div key={chat} data-testid="box" ref={api.ref} /> : null
  }
  const utils = render(<Thread {...initial} />)
  return {
    api: () => api,
    update: (props: ThreadProps) => utils.rerender(<Thread {...props} />),
    box: () => utils.getByTestId('box') as Box,
    unmount: utils.unmount,
  }
}

/** A host that hands the hook the values that mean new content. */
function depsThread(step: number) {
  let api!: Api
  function Thread({ step }: { step: number }) {
    api = useStickyScroll<HTMLDivElement>({ deps: [step] })
    return <div data-testid="box" ref={api.ref} />
  }
  const utils = render(<Thread step={step} />)
  return {
    api: () => api,
    update: (next: number) => utils.rerender(<Thread step={next} />),
    el: measure(utils.getByTestId('box')),
  }
}

describe('useStickyScroll', () => {
  it('follows when a content dep changes', () => {
    const t = depsThread(0)
    t.el.scrollHeight = 1200
    t.update(1)
    expect(t.el.scrollTop).toBe(1200)
  })

  it('leaves the reader alone when deps are unchanged', () => {
    const t = depsThread(0)
    scroll(t.el, 100)
    t.el.scrollHeight = 1200
    t.update(0)
    expect(t.el.scrollTop).toBe(100)
  })

  it('does not steal scroll on a dep change after the reader scrolls up', () => {
    const t = depsThread(0)
    scroll(t.el, 100)
    t.el.scrollHeight = 1200
    t.update(1)
    expect(t.el.scrollTop).toBe(100)
  })

  it('follows when the container is at the bottom', () => {
    const { api, el } = setup()
    el.scrollHeight = 1200
    api().follow()
    expect(el.scrollTop).toBe(1200)
  })

  it('does not steal scroll after the reader scrolls up', () => {
    const { api, el, scrollTo } = setup()
    scrollTo(100)
    expect(api().isStuck).toBe(false)
    el.scrollHeight = 1200
    api().follow()
    expect(el.scrollTop).toBe(100)
    // A non-force follow() respects the pin; it does not silently re-stick.
    expect(api().isStuck).toBe(false)
  })

  it('resumes once the reader is near the bottom again', () => {
    const { api, el, scrollTo } = setup()
    scrollTo(100)
    expect(api().isStuck).toBe(false)
    // Rolling back within the threshold restores the pin from the scroll event.
    scrollTo(580)
    expect(api().isStuck).toBe(true)
    el.scrollHeight = 1200
    api().follow()
    expect(el.scrollTop).toBe(1200)
    expect(api().isStuck).toBe(true)
  })

  it('force re-sticks after a new turn', () => {
    const { api, el, scrollTo } = setup()
    scrollTo(100)
    el.scrollHeight = 1200
    api().follow(true)
    expect(el.scrollTop).toBe(1200)
    el.scrollHeight = 1400
    api().follow()
    expect(el.scrollTop).toBe(1400)
  })

  it('reports isStuck false after scrolling away and true after follow(true)', () => {
    let api!: Api
    function Harness() {
      api = useStickyScroll<HTMLDivElement>()
      return (
        <div data-testid="box" ref={api.ref} style={{ height: 400, overflowY: 'auto' }}>
          <div style={{ height: 1000 }} />
        </div>
      )
    }
    const utils = render(<Harness />)
    const el = measure(utils.getByTestId('box'))
    expect(api.isStuck).toBe(true)
    scroll(el, 100)
    expect(api.isStuck).toBe(false)
    act(() => api.follow(true))
    expect(api.isStuck).toBe(true)
  })

  it('respects a custom threshold', () => {
    const { api, el, scrollTo } = setup({ threshold: 10 })
    scrollTo(580) // 20px from bottom (1000 high), beyond threshold 10
    el.scrollHeight = 1200
    api().follow()
    expect(el.scrollTop).toBe(580)
    scrollTo(795) // 5px from bottom of 1200
    api().follow()
    expect(el.scrollTop).toBe(1200)
  })

  it('keeps follow identity stable', () => {
    const { result, rerender } = renderHook(() => useStickyScroll())
    const first = result.current.follow
    rerender()
    expect(result.current.follow).toBe(first)
  })

  it('renders without touching document during render', () => {
    const spy = vi.spyOn(document, 'querySelector')
    const { result } = renderHook(() => useStickyScroll())
    expect(result.current.ref.current).toBeNull()
    expect(() => result.current.follow()).not.toThrow()
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('stays pinned through the scroll event its own follow fires', () => {
    const { api, el } = setup()
    clampScrollTop(el)
    el.scrollHeight = 1200
    api().follow()
    fireEvent.scroll(el) // the browser reports the programmatic scroll too
    expect(el.scrollTop).toBe(800)
    el.scrollHeight = 1500
    api().follow()
    fireEvent.scroll(el)
    expect(el.scrollTop).toBe(1100)
  })

  it('keeps following with threshold 0', () => {
    const { api, el } = setup({ threshold: 0 })
    clampScrollTop(el)
    el.scrollHeight = 1200
    api().follow()
    fireEvent.scroll(el) // lands exactly on the bottom: 0px left
    el.scrollHeight = 1500
    api().follow()
    expect(el.scrollTop).toBe(1100)
    scroll(el, 1099.6) // at browser zoom the bottom can read a fraction short
    el.scrollHeight = 1800
    api().follow()
    expect(el.scrollTop).toBe(1400)
  })

  it('reads the current threshold after it changes', () => {
    const t = mountThread({ threshold: 10 })
    const el = measure(t.box())
    scroll(el, 570) // 30px from the bottom: beyond 10
    el.scrollHeight = 1200
    t.api().follow()
    expect(el.scrollTop).toBe(570)
    t.update({ threshold: 100 })
    scroll(el, 760) // 40px from the bottom of 1200: within 100
    el.scrollHeight = 1400
    t.api().follow()
    expect(el.scrollTop).toBe(1400)
  })

  it('watches a container that mounts after the first render', () => {
    const t = mountThread({ open: false })
    t.update({ open: true })
    const el = measure(t.box())
    scroll(el, 100)
    el.scrollHeight = 1200
    t.api().follow()
    expect(el.scrollTop).toBe(100)
  })

  it('moves to a container replaced by a key change', () => {
    const t = mountThread({ chat: 'a' })
    const first = measure(t.box())
    scroll(first, 100) // the reader scrolled up in the first chat
    expect(t.api().isStuck).toBe(false)
    t.update({ chat: 'b' })
    const second = measure(t.box())
    expect(second).not.toBe(first)
    // Binding a replacement container resets the pin to a fresh mount's state.
    expect(t.api().isStuck).toBe(true)

    // The new container starts pinned, like a fresh mount.
    second.scrollHeight = 1200
    t.api().follow()
    expect(second.scrollTop).toBe(1200)

    // The old one no longer moves the pin.
    scroll(first, 0)
    second.scrollHeight = 1400
    t.api().follow()
    expect(second.scrollTop).toBe(1400)

    // The new one does.
    scroll(second, 100)
    expect(t.api().isStuck).toBe(false)
    second.scrollHeight = 1600
    t.api().follow()
    expect(second.scrollTop).toBe(100)
  })

  it('binds a new container from follow() before its own effect runs', () => {
    // A host's useLayoutEffect runs before the hook's useEffect has seen the container.
    const { result } = renderHook(() => useStickyScroll<HTMLDivElement>())
    const el = measure(document.createElement('div'))
    result.current.ref.current = el
    expect(result.current.isStuck).toBe(true)
    result.current.follow()
    expect(el.scrollTop).toBe(1000)
    // Binding resets the pin; the new container's own scroll event can clear it.
    expect(result.current.isStuck).toBe(true)
    scroll(el, 100)
    expect(result.current.isStuck).toBe(false)
    el.scrollHeight = 1200
    result.current.follow()
    expect(el.scrollTop).toBe(100)
  })

  it('stays bound through StrictMode effect replays', () => {
    let api!: Api
    function Harness() {
      api = useStickyScroll<HTMLDivElement>()
      return <div data-testid="box" ref={api.ref} />
    }
    const utils = render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    )
    const el = measure(utils.getByTestId('box'))
    scroll(el, 100)
    el.scrollHeight = 1200
    api.follow()
    expect(el.scrollTop).toBe(100)
  })

  it('removes its scroll listener on unmount', () => {
    const add = vi.spyOn(EventTarget.prototype, 'addEventListener')
    const remove = vi.spyOn(EventTarget.prototype, 'removeEventListener')
    try {
      const t = mountThread()
      const el = t.box()
      const scrollListeners = (spy: typeof add | typeof remove) =>
        spy.mock.calls.filter(([type], i) => type === 'scroll' && spy.mock.contexts[i] === el).map(([, fn]) => fn)
      const added = scrollListeners(add)
      expect(added).toHaveLength(1)
      expect(scrollListeners(remove)).toHaveLength(0)
      t.unmount()
      expect(scrollListeners(remove)).toEqual(added)
    } finally {
      add.mockRestore()
      remove.mockRestore()
    }
  })
})
