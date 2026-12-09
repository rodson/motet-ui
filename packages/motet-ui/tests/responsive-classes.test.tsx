import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ModelSelector } from '@/components/ai/model-selector'
import { PromptComposer } from '@/components/ai/prompt-composer'
import { VoiceWave } from '@/components/ai/voice-wave'
import { AlertBanner } from '@/components/console/alert-banner'
import { DataTable } from '@/components/console/data-table'
import { Pagination } from '@/components/console/pagination'
import { Typography } from '@/components/foundation/typography'

// jsdom has no layout, so assert the class string: the responsive switch must
// ride on a namespaced `.motet-*` class and not on a utility pair a host's
// `utilities` layer could beat (Ruling 78).
const removed = ['flex-col', 'flex-row', 'hidden', 'pl-7', 'text-3xl']

function expectNamespaced(el: Element | null, cls: string, alsoGone: string[] = []) {
  expect(el).not.toBeNull()
  expect(el).toHaveClass(cls)
  const tokens = el!.className.split(/\s+/)
  for (const gone of [...removed, ...alsoGone]) expect(tokens).not.toContain(gone)
  expect(tokens.filter((t) => /^(?:sm|md|lg|xl|2xl):/.test(t))).toEqual([])
}

describe('responsive switches use namespaced classes', () => {
  it('AlertBanner', () => {
    const { container } = render(<AlertBanner title="t" action={<button>go</button>} />)
    expectNamespaced(container.firstElementChild, 'motet-stack-row')
    expectNamespaced(container.querySelector('.motet-lead-indent'), 'motet-lead-indent')
  })

  it('Pagination', () => {
    const { container } = render(<Pagination page={1} pageCount={3} onPageChange={() => {}} />)
    expectNamespaced(container.firstElementChild, 'motet-stack-row')
  })

  it('VoiceWave', () => {
    const { container } = render(<VoiceWave state="idle" />)
    expectNamespaced(container.querySelector('.motet-stack-row'), 'motet-stack-row')
  })

  it('DataTable toolbar and search field', () => {
    const { container } = render(
      <DataTable
        rows={[{ id: '1' }]}
        columns={[{ key: 'id', header: 'Id', render: (r) => r.id }]}
        searchFilter={() => true}
      />,
    )
    expectNamespaced(container.querySelector('.motet-toolbar-row'), 'motet-toolbar-row')
    expectNamespaced(container.querySelector('.motet-search-field'), 'motet-search-field', ['w-full'])
  })

  it('ModelSelector tag', () => {
    const { container } = render(
      <ModelSelector models={[{ id: 'a', name: 'Alpha', description: 'd', tag: 'Fast' }]} defaultValue="a" />,
    )
    expectNamespaced(container.querySelector('.motet-reveal-inline-flex'), 'motet-reveal-inline-flex')
  })

  it('PromptComposer send hint', () => {
    const { container } = render(
      <PromptComposer
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        modes={{ deepSearch: false, think: false, web: false }}
        onModesChange={() => {}}
      />,
    )
    expectNamespaced(container.querySelector('.motet-reveal-inline'), 'motet-reveal-inline')
  })

  it('Typography display carries the type scale and line-height in one class', () => {
    const { container } = render(<Typography variant="display">x</Typography>)
    const el = container.firstElementChild!
    expectNamespaced(el, 'motet-display-type')
    expect(el.className).not.toMatch(/leading-/)
  })
})
