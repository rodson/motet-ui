// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, describe, expect, it } from 'vitest'

// Parity (Review Focus 5): the same component, rendered once from the package
// source and once from the generated shadcn app (`@/` -> `.tmp/app`, see
// vitest.config.mjs), must produce identical DOM. Each render gets its own
// root and is torn down before the next, and React's `useId` values are
// normalised, since the counter keeps running across roots.
import * as pkgButton from '../../packages/motet-ui/src/components/foundation/button'
import * as pkgChatMessage from '../../packages/motet-ui/src/components/ai/chat-message'
import * as pkgDataTable from '../../packages/motet-ui/src/components/console/data-table'
import * as pkgModal from '../../packages/motet-ui/src/components/console/modal'
import * as pkgCodeBlock from '../../packages/motet-ui/src/components/ai/code-block'
import * as pkgSelect from '../../packages/motet-ui/src/components/console/select'
import * as regButton from '@/components/motet/button'
import * as regChatMessage from '@/components/motet/chat-message'
import * as regDataTable from '@/components/motet/data-table'
import * as regModal from '@/components/motet/modal'
import * as regCodeBlock from '@/components/motet/code-block'
import * as regSelect from '@/components/motet/select'

afterEach(cleanup)

/** React 19 ids look like `_r_1_` (older: `«r1»`, `:r1:`). */
const normaliseIds = (html) => html.replace(/_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:/g, 'ID')

/** Renders into a fresh root and returns the whole body, portals included. */
function bodyHtml(component, props) {
  render(createElement(component, props))
  const html = normaliseIds(document.body.innerHTML)
  cleanup()
  return html
}

function expectParity(pkgComponent, regComponent, props, mustContain) {
  expect(pkgComponent).toBeDefined()
  expect(regComponent).toBeDefined()
  // Two module instances: the alias must not have resolved back into the package.
  expect(regComponent).not.toBe(pkgComponent)
  const fromPackage = bodyHtml(pkgComponent, props)
  const fromRegistry = bodyHtml(regComponent, props)
  for (const text of mustContain) expect(fromPackage).toContain(text)
  expect(fromRegistry).toBe(fromPackage)
}

describe('parity: generated source renders the same DOM as the package', () => {
  it('Button, across variants, sizes, loading and shortcut', () => {
    for (const props of [
      { children: 'Save' },
      { children: 'Delete', variant: 'danger', size: 'lg' },
      { 'aria-label': 'More', variant: 'ghost', size: 'icon', pill: true },
      { children: 'Run', loading: true, shortcut: '⌘K' },
      { children: 'Next', variant: 'outline', rightIcon: createElement('i', null, '→'), shortcut: 'N' },
    ]) {
      expectParity(pkgButton.Button, regButton.Button, props, ['<button'])
    }
  })

  it('ChatMessage with text, reasoning, tool, sources, code and file parts', () => {
    const parts = [
      { type: 'text', text: 'First paragraph\nsecond line' },
      {
        type: 'reasoning',
        status: 'done',
        durationSeconds: 2,
        steps: [
          { id: 's1', label: 'Check the docs', detail: 'Read the API page' },
          { id: 's2', label: 'Compare versions' },
        ],
      },
      {
        type: 'tool',
        tool: { id: 't1', name: 'web_search', status: 'success', kind: 'search', durationMs: 120, input: 'q', output: 'ok' },
      },
      {
        type: 'sources',
        sources: [
          { id: 'a', title: 'Alpha', url: 'https://www.example.com/a', snippet: 'First' },
          { id: 'b', title: 'Bravo', url: 'https://example.org/b', domain: 'example.org' },
        ],
      },
      { type: 'code', code: 'const answer = 42\nconsole.log(answer)', language: 'ts', filename: 'a.ts' },
      { type: 'file', name: 'report.pdf', size: '2 MB' },
    ]
    const everyPart = ['First paragraph', 'Thought for 2s', 'web_search', '2 sources', 'a.ts', 'report.pdf']
    const cases = [
      [{ id: 'm1', role: 'assistant', parts, modelName: 'Motet', timestamp: '12:00' }, everyPart],
      [
        { id: 'm2', role: 'assistant', parts, vote: 'up', onVoteChange: () => {}, onRegenerate: () => {} },
        everyPart,
      ],
      [{ id: 'm3', role: 'assistant', content: 'Streaming…', streaming: true }, ['Streaming…']],
      [{ id: 'm4', role: 'user', content: 'Hello there' }, ['Hello there']],
      [
        { id: 'm5', role: 'assistant', parts: [{ type: 'reasoning', status: 'thinking', text: 'Planning' }] },
        ['Planning'],
      ],
    ]
    for (const [props, mustContain] of cases) {
      expectParity(pkgChatMessage.ChatMessage, regChatMessage.ChatMessage, props, mustContain)
    }
  })

  it('ChatMessage markdown parity', () => {
    expectParity(
      pkgChatMessage.ChatMessage,
      regChatMessage.ChatMessage,
      { id: 'm', role: 'assistant', content: '**bold**' },
      ['<strong>'],
    )
  })

  it('DataTable: rows, empty, and search + filters + selection + paging', () => {
    const rows = [
      { id: 'r1', name: 'Charlie', count: 3 },
      { id: 'r2', name: 'Alpha', count: 1 },
      { id: 'r3', name: 'Bravo', count: 2 },
    ]
    const columns = [
      { key: 'name', header: 'Name', sortable: true, sortValue: (row) => row.name, render: (row) => row.name },
      { key: 'count', header: 'Count', align: 'right', render: (row) => String(row.count) },
    ]
    const cases = [
      { rows, columns },
      { rows: [], columns },
      {
        rows,
        columns,
        searchFilter: (row, query) => row.name.toLowerCase().includes(query),
        filters: [
          { value: 'all', label: 'All', count: 3 },
          { value: 'odd', label: 'Odd' },
        ],
        selectable: true,
        defaultSelectedIds: ['r1'],
        bulkActions: (ids) => createElement('span', null, `${ids.length} selected`),
        toolbarRight: createElement('span', null, 'toolbar'),
        pageSize: 2,
        density: 'compact',
      },
    ]
    const mustContain = [['<table', 'Charlie'], ['No matching records'], ['<table', '1 selected', 'toolbar']]
    cases.forEach((props, i) => {
      expectParity(pkgDataTable.DataTable, regDataTable.DataTable, props, mustContain[i])
    })
  })

  it('Modal, open (portalled into body) and closed', () => {
    const base = {
      onClose: () => {},
      title: 'Delete key',
      description: 'This cannot be undone.',
      footer: createElement('span', null, 'footer'),
      children: 'Body',
    }
    for (const props of [
      { ...base, open: true },
      { ...base, open: true, size: 'lg' },
      { ...base, open: true, size: 'sm', description: undefined, footer: undefined },
      { ...base, open: false },
    ]) {
      expectParity(pkgModal.Modal, regModal.Modal, props, props.open ? ['role="dialog"', 'data-motet-portal', 'Body'] : [])
    }
  })

  it('CodeBlock and Select (tokenizer and positioned popover plumbing)', () => {
    expectParity(
      pkgCodeBlock.CodeBlock,
      regCodeBlock.CodeBlock,
      { code: 'function add(a, b) {\n  return a + b // sum\n}', language: 'js', filename: 'add.js', runnable: true },
      ['add.js'],
    )
    expectParity(
      pkgSelect.Select,
      regSelect.Select,
      {
        label: 'Region',
        options: [
          { value: 'us', label: 'US East' },
          { value: 'eu', label: 'EU West' },
        ],
        defaultValue: 'eu',
      },
      ['EU West'],
    )
  })
})
