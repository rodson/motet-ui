import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useControllableState } from '@/lib/use-controllable-state'

describe('useControllableState', () => {
  it('seeds internal state from defaultValue when uncontrolled', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useControllableState({ defaultValue: 'a', onChange }))

    expect(result.current[0]).toBe('a')

    act(() => result.current[1]('b'))

    expect(result.current[0]).toBe('b')
    expect(onChange).toHaveBeenCalledExactlyOnceWith('b')
  })

  it('reports without storing the value when controlled', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) =>
        useControllableState({ value, defaultValue: 'ignored', onChange }),
      { initialProps: { value: 'a' } },
    )

    act(() => result.current[1]('b'))

    expect(onChange).toHaveBeenCalledExactlyOnceWith('b')
    expect(result.current[0]).toBe('a')

    rerender({ value: 'b' })
    expect(result.current[0]).toBe('b')
  })

  it('stays controlled when the value equals defaultValue', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useControllableState({ value: 'a', defaultValue: 'a', onChange }),
    )

    act(() => result.current[1]('b'))

    expect(result.current[0]).toBe('a')
  })

  it('falls back to uncontrolled when value is undefined', () => {
    const { result } = renderHook(() =>
      useControllableState<string>({ value: undefined, defaultValue: 'a' }),
    )

    act(() => result.current[1]('b'))

    expect(result.current[0]).toBe('b')
  })

  it('keeps a stable setter across renders', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useControllableState({ value, defaultValue: 'a' }),
      { initialProps: { value: 'a' } },
    )
    const firstSetter = result.current[1]

    rerender({ value: 'b' })

    expect(result.current[1]).toBe(firstSetter)
  })

  it('calls the latest onChange after a rerender', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { result, rerender } = renderHook(
      ({ onChange }: { onChange: (next: string) => void }) =>
        useControllableState({ defaultValue: 'a', onChange }),
      { initialProps: { onChange: first } },
    )

    rerender({ onChange: second })
    act(() => result.current[1]('b'))

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledExactlyOnceWith('b')
  })
})
