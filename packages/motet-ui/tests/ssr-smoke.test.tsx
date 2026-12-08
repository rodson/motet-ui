import { isValidElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import * as api from '@/index'

const isComponent = (name: string, value: unknown): value is React.ElementType => {
  if (!/^[A-Z]/.test(name)) return false
  if (typeof value === 'function') return true
  return typeof value === 'object' && value !== null && '$$typeof' in value
}

describe('SSR smoke', () => {
  const components = Object.entries(api).filter(([name, value]) => isComponent(name, value))

  it('finds the exported components', () => {
    const names = components.map(([n]) => n)
    // Guard against the filter silently matching nothing / dropping a name.
    expect(names).toEqual(
      expect.arrayContaining([
        'ApiKeyInput',
        'Badge',
        'BrandGlyph',
        'Button',
        'Input',
        'Kbd',
        'MotetProvider',
        'SegmentedControl',
        'Slider',
        'Switch',
        'Tabs',
        'Tooltip',
        'SurfaceCard',
        'Toast',
        'Typography',
      ]),
    )
    console.info(`SSR smoke mounted: ${names.join(', ')}`)
  })

  it.each(components)('%s renders to a string without throwing', (_name, Component) => {
    // Deliberately no props: the goal is "no server crash", not valid usage.
    const C = Component as React.ElementType
    expect(isValidElement(<C />)).toBe(true)
    expect(() => renderToString(<C />)).not.toThrow()
  })
})
