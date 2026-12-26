import { render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChatMessage } from '@/components/ai/chat-message'
import { MotetProvider } from '@/components/foundation/provider'
import type { MotetLabels as PublicMotetLabels } from '@/index'
import { DEFAULT_MOTET_LABELS, useMotetLabels } from '@/lib/motet-labels'
import type { MotetLabels } from '@/lib/motet-labels'

/** The English strings shipped by the components today, byte for byte. */
const ENGLISH_LABELS: Required<PublicMotetLabels> = {
  copy: 'Copy',
  copied: 'Copied',
  regenerate: 'Regenerate',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  goodResponse: 'Good response',
  badResponse: 'Bad response',
  previousBranch: 'Previous branch',
  nextBranch: 'Next branch',
  error: 'Error',
  retry: 'Retry',
  sources: 'Sources',
  copyStep: 'Copy step',
  copiedStep: 'Copied',
  approve: 'Approve',
  deny: 'Deny',
  approved: 'Approved',
  denied: 'Denied',
  arguments: 'Arguments',
  scrollToBottom: 'Scroll to bottom',
  menu: 'Menu',
  copyApiKey: 'Copy API key',
  clearSearch: 'Clear search',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  noMatchingRecords: 'No matching records',
}

const LABEL_KEYS = Object.keys(ENGLISH_LABELS) as (keyof MotetLabels)[]

function LabelsProbe({ testId = 'labels' }: { testId?: string }) {
  const labels = useMotetLabels()
  return (
    <div data-testid={testId}>
      {LABEL_KEYS.map((key) => (
        <span key={key} data-label={key}>
          {labels[key]}
        </span>
      ))}
    </div>
  )
}

function label(testId: string, key: keyof MotetLabels) {
  return screen.getByTestId(testId).querySelector(`[data-label="${key}"]`)
}

describe('MotetProvider', () => {
  it('renders .motet with obsidian theme by default', () => {
    render(<MotetProvider data-testid="p">x</MotetProvider>)
    const el = screen.getByTestId('p')
    expect(el.classList.contains('motet')).toBe(true)
    expect(el).toHaveAttribute('data-mt-theme', 'obsidian')
  })
  it('accepts theme, className and div props', () => {
    render(
      <MotetProvider theme="paper" className="extra" id="root">
        x
      </MotetProvider>,
    )
    const el = screen.getByText('x')
    expect(el).toHaveAttribute('data-mt-theme', 'paper')
    expect(el.className).toBe('motet extra')
    expect(el.id).toBe('root')
  })
  it('renders on the server', () => {
    expect(renderToString(<MotetProvider>y</MotetProvider>)).toContain('data-mt-theme="obsidian"')
  })

  it('renders unchanged defaults without labels', () => {
    render(
      <MotetProvider data-testid="p">
        <LabelsProbe />
      </MotetProvider>,
    )
    const el = screen.getByTestId('p')
    expect(el.classList.contains('motet')).toBe(true)
    expect(el).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(el.getAttributeNames().sort()).toEqual(['class', 'data-mt-theme', 'data-testid'])
    expect(DEFAULT_MOTET_LABELS).toEqual(ENGLISH_LABELS)
    expect(screen.getByTestId('labels').textContent).toBe(Object.values(ENGLISH_LABELS).join(''))
    expect(label('labels', 'copy')?.textContent).toBe('Copy')
    expect(label('labels', 'noMatchingRecords')?.textContent).toBe('No matching records')
  })

  it('passes labels through context', () => {
    const labels: MotetLabels = {
      copy: '复制',
      approve: <strong>批准</strong>,
      sources: '来源',
    }
    render(
      <MotetProvider data-testid="p" labels={labels}>
        <LabelsProbe />
      </MotetProvider>,
    )
    expect(label('labels', 'copy')?.textContent).toBe('复制')
    expect(label('labels', 'approve')?.textContent).toBe('批准')
    expect(label('labels', 'sources')?.textContent).toBe('来源')
    expect(label('labels', 'retry')?.textContent).toBe('')
    expect(screen.getByTestId('p').getAttributeNames().sort()).toEqual([
      'class',
      'data-mt-theme',
      'data-testid',
    ])
  })

  it('inner provider labels win in nested providers', () => {
    render(
      <MotetProvider data-testid="outer" labels={{ copy: 'outer' }}>
        <LabelsProbe testId="outer-labels" />
        <MotetProvider data-testid="inner" labels={{ copy: 'inner' }}>
          <LabelsProbe testId="inner-labels" />
        </MotetProvider>
        <LabelsProbe testId="outer-after" />
      </MotetProvider>,
    )
    expect(label('outer-labels', 'copy')?.textContent).toBe('outer')
    expect(label('inner-labels', 'copy')?.textContent).toBe('inner')
    expect(label('outer-after', 'copy')?.textContent).toBe('outer')
    expect(screen.getByTestId('outer')).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(screen.getByTestId('inner').getAttributeNames().sort()).toEqual([
      'class',
      'data-mt-theme',
      'data-testid',
    ])
  })

  it('an inner provider without labels resets the subtree to the English defaults', () => {
    render(
      <MotetProvider data-testid="outer" labels={{ copy: 'Kopieer' }}>
        <ChatMessage id="outer-message" role="assistant" content="outer" />
        <MotetProvider data-testid="inner">
          <LabelsProbe testId="inner-labels" />
          <ChatMessage id="inner-message" role="assistant" content="inner" />
        </MotetProvider>
      </MotetProvider>,
    )
    const inner = within(screen.getByTestId('inner'))
    expect(within(screen.getByTestId('outer')).getByRole('button', { name: 'Kopieer' })).toBeInTheDocument()
    expect(inner.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(inner.queryByRole('button', { name: 'Kopieer' })).toBeNull()
    expect(label('inner-labels', 'copy')?.textContent).toBe('Copy')
    expect(label('inner-labels', 'retry')?.textContent).toBe('Retry')
  })

  it('renders on the server with labels', () => {
    const html = renderToString(
      <MotetProvider labels={{ copy: '复制', goodResponse: '好评' }}>
        <LabelsProbe />
      </MotetProvider>,
    )
    expect(html).toContain('class="motet"')
    expect(html).toContain('data-mt-theme="obsidian"')
    expect(html).toContain('复制')
    expect(html).toContain('好评')
    expect(html).not.toContain('labels=')
  })
})
