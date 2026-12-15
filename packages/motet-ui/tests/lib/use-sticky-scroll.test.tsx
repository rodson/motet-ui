import { fireEvent, render, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useStickyScroll } from '@/lib/use-sticky-scroll'

type Api = ReturnType<typeof useStickyScroll<HTMLDivElement>>

function setup(options?: { threshold?: number }, metrics = { scrollHeight: 1000, clientHeight: 400, scrollTop: 600 }) {
  let api!: Api
  function Harness() {
    api = useStickyScroll<HTMLDivElement>(options)
    return <div data-testid="box" ref={api.ref} />
  }
  const utils = render(<Harness />)
  const el = utils.getByTestId('box')
  for (const [key, value] of Object.entries(metrics)) {
    Object.defineProperty(el, key, { configurable: true, writable: true, value })
  }
  const scrollTo = (top: number) => {
    ;(el as unknown as { scrollTop: number }).scrollTop = top
    fireEvent.scroll(el)
  }
  return { api: () => api, el: el as HTMLDivElement & { scrollTop: number; scrollHeight: number }, scrollTo }
}

describe('useStickyScroll', () => {
  it('follows when the container is at the bottom', () => {
    const { api, el } = setup()
    el.scrollHeight = 1200
    api().follow()
    expect(el.scrollTop).toBe(1200)
  })

  it('does not steal scroll after the reader scrolls up', () => {
    const { api, el, scrollTo } = setup()
    scrollTo(100)
    el.scrollHeight = 1200
    api().follow()
    expect(el.scrollTop).toBe(100)
  })

  it('resumes once the reader is near the bottom again', () => {
    const { api, el, scrollTo } = setup()
    scrollTo(100)
    scrollTo(580)
    el.scrollHeight = 1200
    api().follow()
    expect(el.scrollTop).toBe(1200)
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
})
