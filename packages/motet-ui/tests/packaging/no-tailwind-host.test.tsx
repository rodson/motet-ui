import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { injectStyle, loadDist, readDistStyles, unstyledClasses } from './dist'

/**
 * Review Focus 3: a consumer with zero Tailwind imports `motet-ui/styles.css`
 * and every component is styled. The stylesheet below is the built file, the
 * components come from the built bundle, and nothing else is on the page.
 */
let api: Awaited<ReturnType<typeof loadDist>>
const css = readDistStyles()
let removeStyle: () => void

beforeAll(async () => {
  api = await loadDist()
})
afterEach(() => removeStyle?.())

function mount(ui: React.ReactElement) {
  removeStyle = injectStyle(css)
  return render(<div className="motet" data-testid="root">{ui}</div>)
}

describe('built package without a Tailwind host', () => {
  it('styles Button from the --mt tokens', () => {
    const { Button } = api
    mount(
      <>
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
      </>,
    )
    const primary = getComputedStyle(screen.getByRole('button', { name: 'Primary' }))
    expect(primary.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(primary.color).toBe('rgb(9, 9, 11)')
    expect(primary.height).toBe('36px')
    expect(primary.display).toBe('inline-flex')

    const secondary = getComputedStyle(screen.getByRole('button', { name: 'Secondary' }))
    expect(secondary.backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(secondary.borderTopStyle).toBe('solid')
    expect(secondary.borderTopColor).toBe('rgba(255, 255, 255, 0.06)')
  })

  it('styles ChatMessage (user bubble and assistant row)', () => {
    const { ChatMessage } = api
    mount(
      <>
        <ChatMessage id="u" role="user" parts={[{ type: 'text', text: 'Hello' }]} />
        <ChatMessage id="a" role="assistant" parts={[{ type: 'text', text: 'Hi there' }]} />
      </>,
    )
    const bubble = document.querySelector<HTMLElement>('[class*="mt-bg-user-bubble"]')!
    const bubbleStyle = getComputedStyle(bubble)
    expect(bubbleStyle.backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(bubbleStyle.borderTopStyle).toBe('solid')
    expect(bubbleStyle.paddingLeft).toBe('16px')
    expect(getComputedStyle(screen.getByText('Hi there').closest('div')!).fontSize).toBe('14.5px')
  })

  it('styles DataTable (header row, cells, container)', () => {
    const { DataTable } = api
    mount(
      <DataTable
        rows={[{ id: '1', name: 'Alpha' }]}
        columns={[{ key: 'name', header: 'Name', render: (r: { name: string }) => r.name }]}
      />,
    )
    const headerRow = screen.getAllByRole('row')[0]!
    expect(getComputedStyle(headerRow).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(headerRow).borderBottomStyle).toBe('solid')
    expect(getComputedStyle(within(headerRow).getByRole('columnheader')).textAlign).toBe('left')
    expect(getComputedStyle(screen.getByRole('table')).borderCollapse).toBe('collapse')
  })

  it('styles the portaled overlays through their own .motet root', async () => {
    const { Modal } = api
    mount(
      <Modal open onClose={() => {}} title="Dialog">
        body
      </Modal>,
    )
    const dialog = await screen.findByRole('dialog')
    const style = getComputedStyle(dialog)
    expect(dialog.closest('[data-motet-portal]')).toHaveClass('motet')
    expect(style.backgroundColor).toBe('rgb(18, 18, 21)')
    expect(style.borderTopStyle).toBe('solid')
    expect(getComputedStyle(dialog.parentElement!).position).toBe('fixed')
  })

  it('ships a selector for every class the rendered components use', async () => {
    const { Button, ChatMessage, DataTable, Modal, SlideOverDrawer, MetricCard, UsageQuotaBar, AlertBanner } = api
    mount(
      <>
        <Button>Go</Button>
        <ChatMessage id="a" role="assistant" parts={[{ type: 'text', text: 'Hi' }]} />
        <DataTable rows={[{ id: '1', n: 'A' }]} columns={[{ key: 'n', header: 'N', render: (r: { n: string }) => r.n }]} />
        <MetricCard label="L" value="1" delta={{ value: '1%', direction: 'up' }} bars={[10, 80]} />
        <UsageQuotaBar label="Q" used={9} limit={10} meta="m" />
        <AlertBanner tone="warning" title="T" description="D" dismissible />
        <Modal open onClose={() => {}} title="M" description="d" footer={<span>f</span>}>
          x
        </Modal>
        <SlideOverDrawer open onClose={() => {}} title="S" subtitle="s" footer={<span>f</span>}>
          x
        </SlideOverDrawer>
      </>,
    )
    await screen.findAllByRole('dialog')
    expect(unstyledClasses(document.body, css)).toEqual([])
  })
})
