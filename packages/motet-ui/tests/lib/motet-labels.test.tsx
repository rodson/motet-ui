import { describe, expect, it } from 'vitest'
import { labelText } from '@/lib/motet-labels'

const FALLBACK = 'Fallback label'

describe('labelText', () => {
  it('returns a string label as-is', () => {
    expect(labelText('Copy', FALLBACK)).toBe('Copy')
  })

  it('stringifies a numeric label', () => {
    expect(labelText(3, FALLBACK)).toBe('3')
  })

  it('keeps the fallback for non-text labels', () => {
    expect(labelText(<span>Copy</span>, FALLBACK)).toBe(FALLBACK)
    expect(labelText(null, FALLBACK)).toBe(FALLBACK)
    expect(labelText(undefined, FALLBACK)).toBe(FALLBACK)
    expect(labelText(true, FALLBACK)).toBe(FALLBACK)
    expect(labelText(false, FALLBACK)).toBe(FALLBACK)
  })
})
