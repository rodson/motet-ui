import { afterEach, describe, expect, it, vi } from 'vitest'

// React 19 no longer warns about useLayoutEffect on the server, but the peer
// range is react >=18, which does. So assert the structural fact instead: when
// the module loads without a window, the hook must not touch useLayoutEffect.
describe('usePaintLayer on the server', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.doUnmock('react')
    vi.resetModules()
  })

  it('does not call useLayoutEffect and renders undefined', async () => {
    vi.resetModules()
    const layoutSpy = vi.fn()
    vi.doMock('react', async (importOriginal) => {
      const actual = await importOriginal<typeof import('react')>()
      return {
        ...actual,
        useLayoutEffect: (...args: Parameters<typeof actual.useLayoutEffect>) => {
          layoutSpy()
          return actual.useLayoutEffect(...args)
        },
      }
    })
    const { renderToString } = await import('react-dom/server')
    vi.stubGlobal('window', undefined)
    const { usePaintLayer } = await import('@/lib/use-paint-layer')

    let seen: number | undefined | 'unset' = 'unset'
    function Probe() {
      seen = usePaintLayer(true)
      return null
    }
    const { createElement } = await import('react')
    expect(() => renderToString(createElement(Probe))).not.toThrow()
    expect(seen).toBeUndefined()
    expect(layoutSpy).not.toHaveBeenCalled()
  })
})
