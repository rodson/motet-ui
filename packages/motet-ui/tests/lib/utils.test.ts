import { describe, expect, it } from 'vitest'
import { cn } from '@/lib/utils'

describe('cn', () => {
  it('joins class names', () => {
    expect(cn('a', 'b')).toBe('a b')
  })

  it('drops falsy values', () => {
    expect(cn('a', false, null, undefined, '', 'b')).toBe('a b')
  })

  it('accepts arrays and objects through clsx', () => {
    expect(cn(['a', { b: true, c: false }], 'd')).toBe('a b d')
  })

  it('lets a later conflicting utility win', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4')
    expect(cn('bg-[var(--mt-bg-subtle)]', 'bg-[var(--mt-bg-hover)]')).toBe(
      'bg-[var(--mt-bg-hover)]',
    )
  })

  it('keeps non-conflicting utilities', () => {
    expect(cn('p-2 text-sm', 'font-medium')).toBe('p-2 text-sm font-medium')
  })
})
