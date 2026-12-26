import { describe, expect, it } from 'vitest'
import { labelText } from '../../src/lib/motet-labels'

describe('labelText', () => {
  it('returns a string label as-is', () => {
    expect(labelText('Copy', 'Fallback')).toBe('Copy')
  })

  it('stringifies a numeric label', () => {
    expect(labelText(3, 'Fallback')).toBe('3')
  })

  it('keeps the fallback for non-text labels', () => {
    const fallback = 'Fallback label'
    expect(labelText(<span>Copy</span>, fallback)).toBe(fallback)
    expect(labelText(null, fallback)).toBe(fallback)
    expect(labelText(undefined, fallback)).toBe(fallback)
    expect(labelText(true, fallback)).toBe(fallback)
    expect(labelText(false, fallback)).toBe(fallback)
  })
})
