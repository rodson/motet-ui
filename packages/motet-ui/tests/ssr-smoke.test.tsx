import { isValidElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import * as api from '@/index'

const isComponent = (name: string, value: unknown): value is React.ElementType => {
  if (!/^[A-Z]/.test(name)) return false
  if (typeof value === 'function') return true
  return typeof value === 'object' && value !== null && '$$typeof' in value
}

// Components whose props have no safe empty default get the minimum to render.
const requiredProps: Record<string, object> = {
  ProcessTimeline: { status: 'done', durationSeconds: 1, steps: [{ id: 'a', kind: 'search', label: 'Searched the web: motet-ui' }] },
  CodeBlock: { code: '' },
  ChatMessage: { id: 'm', role: 'assistant' },
  PromptComposer: {
    value: '',
    onChange: () => {},
    onSubmit: () => {},
    modes: { deepSearch: false, think: false, web: false },
    onModesChange: () => {},
  },
  PromptStarterGrid: { onSelect: () => {} },
  DataTable: { rows: [], columns: [] },
  Select: { options: [] },
  Pagination: { page: 1, pageCount: 1, onPageChange: () => {} },
  EmptyState: { title: 'Empty' },
  Breadcrumbs: { items: [] },
  Modal: { open: true, onClose: () => {}, title: 'Title', children: null },
  SlideOverDrawer: { open: true, onClose: () => {}, title: 'Title', children: null },
  MetricCard: { label: 'Label', value: '0' },
  UsageQuotaBar: { label: 'Quota', used: 0, limit: 1 },
  AlertBanner: { title: 'Title' },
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
        'MotetMark',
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
        'CodeBlock',
        'ProcessTimeline',
        'ChatMessage',
        'PromptComposer',
        'ModelSelector',
        'PromptStarterGrid',
        'DataTable',
        'Select',
        'Pagination',
        'EmptyState',
        'Breadcrumbs',
        'Modal',
        'SlideOverDrawer',
        'MetricCard',
        'UsageQuotaBar',
        'AlertBanner',
      ]),
    )
    console.info(`SSR smoke mounted: ${names.join(', ')}`)
  })

  it('no longer exports the removed ai components', () => {
    for (const name of [
      'ThinkingAccordion',
      'ToolCallCard',
      'SourceCitations',
      'InlineCitation',
      'StreamingText',
      'StreamingCursor',
      'VoiceWave',
      'CommandPalette',
    ]) {
      expect(api).not.toHaveProperty(name)
    }
  })

  it.each(components)('%s renders to a string without throwing', (name, Component) => {
    // Goal is "no server crash", not valid usage: no props unless required to type-check.
    const C = Component as React.ElementType
    const props = requiredProps[name] ?? {}
    expect(isValidElement(<C {...props} />)).toBe(true)
    expect(() => renderToString(<C {...props} />)).not.toThrow()
  })
})
