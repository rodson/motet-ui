import { fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChatMessage } from '@/components/ai/chat-message'
import { PromptComposer } from '@/components/ai/prompt-composer'
import { AttachmentThumbnail } from '@/components/ai/attachment-thumbnail'
import { ApiKeyInput } from '@/components/foundation/api-key-input'
import { DataTable } from '@/components/console/data-table'
import { ProcessTimeline } from '@/components/ai/process-timeline'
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
  message: 'Message',
  attachFiles: 'Attach files',
  stopGenerating: 'Stop generating',
  sendMessage: 'Send message',
  messageActions: 'Message actions',
  closePreview: 'Close preview',
  hideApiKey: 'Hide API key',
  revealApiKey: 'Reveal API key',
  previewAttachment: 'Preview',
  removeAttachment: 'Remove',
  selectAllRowsOnPage: 'Select all rows on this page',
  selectRow: 'Select row',
  rowSelected: 'row selected',
  rowsSelected: 'rows selected',
  sourceOne: 'source',
  sourcesMany: 'sources',
  waiting: 'Waiting',
  resetFilters: 'Reset Filters',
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
    expect(within(screen.getByTestId('outer')).queryByRole('button', { name: 'Kopieer' })).not.toBeNull()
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

describe('provider aria labels', () => {
  const labels: MotetLabels = {
    message: '消息',
    attachFiles: '附加文件',
    stopGenerating: '停止生成',
    sendMessage: '发送',
    messageActions: '消息操作',
    closePreview: '关闭预览',
    revealApiKey: '显示密钥',
    hideApiKey: '隐藏密钥',
  }

  it('overrides aria labels that used to be hardcoded', () => {
    render(
      <MotetProvider labels={labels}>
        <PromptComposer value="" onChange={() => {}} onSubmit={() => {}} onAttach={() => {}} attachments={[]} />
        <PromptComposer value="" onChange={() => {}} onSubmit={() => {}} onAttach={() => {}} attachments={[]} onStop={() => {}} isStreaming />
        <ChatMessage id="m" role="assistant" content="Answer." onCopy={() => {}} />
        <AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" />
        <ApiKeyInput value="sk-test-1234567890abcdefWXYZ" />
      </MotetProvider>,
    )
    expect(screen.getAllByRole('textbox', { name: '消息' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: '附加文件' })).toHaveLength(2)
    expect(screen.getByRole('button', { name: '发送' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '停止生成' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '消息操作' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '显示密钥' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Preview shot.png/ }))
    expect(screen.getByRole('button', { name: '关闭预览' })).toBeInTheDocument()
  })

  it('keeps the English aria labels when no provider labels are given', () => {
    render(
      <div>
        <PromptComposer value="" onChange={() => {}} onSubmit={() => {}} onAttach={() => {}} attachments={[]} />
        <ChatMessage id="m" role="assistant" content="Answer." onCopy={() => {}} />
        <ApiKeyInput value="sk-test-1234567890abcdefWXYZ" />
      </div>,
    )
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Attach files' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reveal API key' })).toBeInTheDocument()
  })
})

describe('provider visible and templated labels', () => {
  const zh: MotetLabels = {
    previewAttachment: '预览',
    removeAttachment: '移除',
    selectAllRowsOnPage: '选中本页全部',
    selectRow: '选中行',
    rowSelected: '行已选',
    rowsSelected: '行已选',
    sourceOne: '个来源',
    sourcesMany: '个来源',
    waiting: '等待中',
    resetFilters: '重置筛选',
  }
  const rows = [{ id: 'r1', name: 'Alpha' }]
  const columns = [{ key: 'name', header: 'Name', render: (row: { name: string }) => row.name }]

  it('overrides templated aria-labels, plurals and visible words', () => {
    render(
      <MotetProvider labels={zh}>
        <AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" onRemove={() => {}} />
        <DataTable rows={rows} columns={columns} selectable defaultSelectedIds={['r1']} />
        <DataTable rows={rows} columns={columns} query="zzz" searchFilter={() => false} />
        <ChatMessage
          id="m"
          role="assistant"
          content="Answer"
          parts={[{ type: 'sources', sources: [{ id: 's1', title: 'A', url: 'https://x.test/a' }] }]}
        />
        <ProcessTimeline
          status="running"
          durationSeconds={null}
          steps={[{ id: 'w', kind: 'toolCall', badge: 'x', status: 'waiting' }]}
          defaultOpen
        />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '预览 shot.png' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '移除 shot.png' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: '选中本页全部' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: '选中行 r1' })).toBeInTheDocument()
    expect(screen.getByText('行已选')).toBeInTheDocument()
    expect(screen.getByText('1 个来源')).toBeInTheDocument()
    expect(screen.getByText('等待中')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重置筛选' })).toBeInTheDocument()
  })

  it('keeps the English strings byte for byte without provider labels', () => {
    render(
      <div>
        <AttachmentThumbnail name="shot.png" url="data:image/png;base64,AAAA" onRemove={() => {}} />
        <DataTable rows={rows} columns={columns} selectable defaultSelectedIds={['r1']} />
        <ChatMessage
          id="m"
          role="assistant"
          content="Answer"
          parts={[{ type: 'sources', sources: [{ id: 's1', title: 'A', url: 'https://x.test/a' }] }]}
        />
      </div>,
    )
    expect(screen.getByRole('button', { name: 'Preview shot.png' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove shot.png' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Select row r1' })).toBeInTheDocument()
    expect(screen.getByText('row selected')).toBeInTheDocument()
    expect(screen.getByText('1 source')).toBeInTheDocument()
  })
})
