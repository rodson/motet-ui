import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as previews from '@/components/previews/console'
import { Zh } from './helpers/zh'

const rowIds = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => /req_\d+/.exec(r.textContent ?? '')?.[0])

const sortHeader = (name: string) => screen.getByRole('columnheader', { name: new RegExp(name) })

describe('console previews', () => {
  it('render without throwing, in both locales', () => {
    for (const [name, Demo] of Object.entries(previews)) {
      expect(() => render(<Demo />).unmount(), name).not.toThrow()
      expect(() => render(<Zh><Demo /></Zh>).unmount(), `${name} (zh)`).not.toThrow()
    }
  })

  describe('DataTable', () => {
    it('shows the first page of a 14-row table', () => {
      render(<previews.DataTableDemo />)
      expect(rowIds()).toEqual(['req_01', 'req_02', 'req_03', 'req_04', 'req_05'])
      expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('1–5 of 14')
    })

    it('pages forward and back', () => {
      render(<previews.DataTableDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(rowIds()[0]).toBe('req_06')
      expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('6–10 of 14')
      fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
      expect(rowIds()[0]).toBe('req_01')
    })

    it('sorts: ascending, descending, then back to the original order', () => {
      render(<previews.DataTableDemo />)
      expect(sortHeader('Latency')).toHaveAttribute('aria-sort', 'none')
      fireEvent.click(within(sortHeader('Latency')).getByRole('button'))
      expect(sortHeader('Latency')).toHaveAttribute('aria-sort', 'ascending')
      expect(rowIds()).toEqual(['req_04', 'req_10', 'req_01', 'req_07', 'req_13'])
      fireEvent.click(within(sortHeader('Latency')).getByRole('button'))
      expect(sortHeader('Latency')).toHaveAttribute('aria-sort', 'descending')
      expect(rowIds()[0]).toBe('req_05')
      fireEvent.click(within(sortHeader('Latency')).getByRole('button'))
      expect(sortHeader('Latency')).toHaveAttribute('aria-sort', 'none')
      expect(rowIds()[0]).toBe('req_01')
    })

    it('does not swallow a click that lands on the header text, and one sort column at a time', () => {
      render(<previews.DataTableDemo />)
      fireEvent.click(within(sortHeader('Latency')).getByText('Latency'))
      expect(sortHeader('Latency')).toHaveAttribute('aria-sort', 'ascending')
      fireEvent.click(within(sortHeader('Tokens')).getByRole('button'))
      expect(sortHeader('Tokens')).toHaveAttribute('aria-sort', 'ascending')
      expect(sortHeader('Latency')).toHaveAttribute('aria-sort', 'none')
      // Status has no sortValue in the demo: its header is plain text, not a button.
      expect(within(sortHeader('Status')).queryByRole('button')).toBeNull()
    })

    it('searches, resets to page 1, and shows the empty state with a reset', () => {
      render(<previews.DataTableDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      const search = screen.getByRole('textbox', { name: 'Search requests…' })
      fireEvent.change(search, { target: { value: 'atlas-l' } })
      expect(rowIds()).toEqual(['req_02', 'req_05', 'req_08', 'req_12'])
      expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('1–4 of 4')
      fireEvent.change(search, { target: { value: 'zzz' } })
      expect(screen.getByText('No matching records')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }))
      expect(rowIds()).toHaveLength(5)
      expect(search).toHaveValue('')
    })

    it('filters with pills (pressed state and counts)', () => {
      render(<previews.DataTableDemo />)
      const all = screen.getByRole('button', { name: /^All/ })
      const failed = screen.getByRole('button', { name: /^Failed/ })
      expect(all).toHaveAttribute('aria-pressed', 'true')
      expect(failed).toHaveTextContent('3')
      fireEvent.click(failed)
      expect(failed).toHaveAttribute('aria-pressed', 'true')
      expect(all).toHaveAttribute('aria-pressed', 'false')
      expect(rowIds()).toEqual(['req_03', 'req_08', 'req_11'])
    })

    it('selects rows, selects the page, keeps the selection across pages, clears', () => {
      render(<previews.DataTableDemo />)
      const all = screen.getByRole('checkbox', { name: 'Select all rows on this page' })
      expect(all).toHaveAttribute('aria-checked', 'false')
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row req_02' }))
      expect(all).toHaveAttribute('aria-checked', 'mixed')
      expect(screen.getByText('row selected')).toBeInTheDocument()
      fireEvent.click(all)
      expect(all).toHaveAttribute('aria-checked', 'true')
      expect(screen.getByText('rows selected')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toHaveAttribute('aria-checked', 'false')
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row req_06' }))
      expect(screen.getByText('rows selected').previousElementSibling).toHaveTextContent('6')
      fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
      expect(screen.queryByText(/rows? selected/)).toBeNull()
    })

    it('sorting keeps the selection', () => {
      render(<previews.DataTableDemo />)
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row req_04' }))
      fireEvent.click(within(sortHeader('Tokens')).getByRole('button'))
      expect(rowIds()).toEqual(['req_05', 'req_14', 'req_11', 'req_03', 'req_04'])
      expect(screen.getByRole('checkbox', { name: 'Select row req_04' })).toHaveAttribute('aria-checked', 'true')
    })

    it('runs a bulk action on the selection', () => {
      render(<previews.DataTableDemo />)
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row req_03' }))
      fireEvent.click(screen.getByRole('button', { name: 'Retry selected' }))
      expect(screen.getByTestId('table-note')).toHaveTextContent('Retried 1')
      expect(screen.queryByText(/rows? selected/)).toBeNull()
    })

    it('zh: Chinese search placeholder, pills and bulk action; no English default', () => {
      render(<Zh><previews.DataTableDemo /></Zh>)
      expect(screen.getByRole('textbox', { name: '搜索请求…' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /^全部/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select row req_01' }))
      expect(screen.getByRole('button', { name: '重试所选' })).toBeInTheDocument()
      expect(screen.queryByText('Search requests…')).toBeNull()
    })

    it('row click: Enter on a focused row opens it, a click on its checkbox-free cell too', () => {
      render(<previews.DataTableRowClick />)
      const row = screen.getAllByRole('row')[1]
      expect(row).toHaveAttribute('tabindex', '0')
      fireEvent.keyDown(row, { key: 'Enter' })
      expect(screen.getByTestId('opened')).toHaveTextContent('req_01')
      fireEvent.click(screen.getAllByRole('row')[2])
      expect(screen.getByTestId('opened')).toHaveTextContent('req_02')
    })

    it('custom empty state', () => {
      render(<previews.DataTableEmpty />)
      expect(screen.getByText('Nothing logged yet')).toBeInTheDocument()
      expect(screen.queryByRole('table')).toBeNull()
    })
  })

  describe('Select', () => {
    it('opens, chooses with the mouse, reports the value, closes', () => {
      render(<previews.SelectDemo />)
      const trigger = screen.getByRole('button', { name: /Region/ })
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(trigger)
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getAllByRole('option')).toHaveLength(4)
      fireEvent.click(screen.getByRole('option', { name: /Frankfurt/ }))
      expect(screen.queryByRole('listbox')).toBeNull()
      expect(screen.getByTestId('select-value')).toHaveTextContent('eu-central')
      expect(document.activeElement).toBe(trigger)
    })

    it('opens with ArrowDown, moves, selects with Enter, closes on Escape', () => {
      render(<previews.SelectDemo />)
      const trigger = screen.getByRole('button', { name: /Region/ })
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      const list = screen.getByRole('listbox')
      fireEvent.keyDown(list, { key: 'End' })
      fireEvent.keyDown(list, { key: 'Enter' })
      expect(screen.getByTestId('select-value')).toHaveTextContent('ap-south')
      fireEvent.click(trigger)
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('listbox')).toBeNull()
      expect(document.activeElement).toBe(trigger)
    })

    it('filters its options when typing in the search box of the filterable variant', () => {
      render(<previews.SelectFiltered />)
      fireEvent.change(screen.getByRole('textbox', { name: 'Filter regions' }), { target: { value: 'fra' } })
      fireEvent.click(screen.getByRole('button', { name: /Region/ }))
      expect(screen.getAllByRole('option')).toHaveLength(1)
    })

    it('a disabled select does not open', () => {
      render(<previews.SelectDemo />)
      const disabled = screen.getByRole('button', { name: /Plan/ })
      expect(disabled).toBeDisabled()
      fireEvent.click(disabled)
      expect(screen.queryByRole('listbox')).toBeNull()
    })
  })

  describe.each([
    ['Modal', 'ModalDemo', 'Create API key', 'Close dialog', 'Create key'],
    ['SlideOverDrawer', 'SlideOverDrawerDemo', 'req_03', 'Close drawer', 'Open request'],
  ] as const)('%s', (_label, demo, title, closeName, openName) => {
    const Demo = previews[demo]
    const open = () => fireEvent.click(screen.getByRole('button', { name: openName }))

    it('opens as a modal dialog named by its title, with focus inside', () => {
      render(<Demo />)
      expect(screen.queryByRole('dialog')).toBeNull()
      open()
      const dialog = screen.getByRole('dialog', { name: new RegExp(title) })
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog.contains(document.activeElement)).toBe(true)
    })

    it('closes with the close button and puts focus back on the trigger', () => {
      render(<Demo />)
      const trigger = screen.getByRole('button', { name: openName })
      trigger.focus()
      open()
      fireEvent.click(screen.getByRole('button', { name: closeName }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(document.activeElement).toBe(trigger)
    })

    it('closes on Escape, on a backdrop press, and not on a press inside the panel', () => {
      render(<Demo />)
      open()
      fireEvent.mouseDown(screen.getByRole('dialog'))
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).toBeNull()
      open()
      fireEvent.mouseDown(screen.getByRole('dialog').parentElement!)
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('traps Tab while open and leaks nothing after closing', () => {
      render(<Demo />)
      open()
      const dialog = screen.getByRole('dialog')
      const tabbables = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input, [tabindex]'))
      const last = tabbables[tabbables.length - 1]
      last.focus()
      const wrapped = fireEvent.keyDown(last, { key: 'Tab' })
      expect(wrapped).toBe(false) // the trap preventDefault()ed the Tab
      expect(dialog.contains(document.activeElement)).toBe(true)
      expect(document.activeElement).toBe(tabbables[0])
      fireEvent.keyDown(document, { key: 'Escape' })
      // closed: a Tab is the browser's again, and a second Escape is a no-op
      expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(true)
      expect(() => fireEvent.keyDown(document, { key: 'Escape' })).not.toThrow()
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('reopens cleanly: one Escape closes it, a stale layer does not swallow keys', () => {
      render(<Demo />)
      for (let i = 0; i < 3; i++) {
        open()
        expect(screen.getByRole('dialog')).toBeInTheDocument()
        fireEvent.keyDown(document, { key: 'Escape' })
        expect(screen.queryByRole('dialog')).toBeNull()
      }
    })

    it('unmounting while open removes the portal', () => {
      const { unmount } = render(<Demo />)
      open()
      unmount()
      expect(document.querySelector('[data-motet-portal]')).toBeNull()
    })

    it('is themed by the surrounding .motet root', () => {
      const { container } = render(<div className="motet" data-mt-theme="paper"><Demo /></div>)
      expect(container).toBeTruthy()
      open()
      expect(document.querySelector('[data-motet-portal]')?.getAttribute('data-mt-theme')).toBe('paper')
    })
  })

  describe('Modal specifics', () => {
    it('submits from the footer and reports the name', () => {
      render(<previews.ModalDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Create key' }))
      fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'ci-runner' } })
      fireEvent.click(screen.getByRole('button', { name: 'Create' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(screen.getByTestId('modal-note')).toHaveTextContent('ci-runner')
    })

    it('Cancel closes without creating', () => {
      render(<previews.ModalDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Create key' }))
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(screen.getByTestId('modal-note')).toHaveTextContent('Nothing created')
    })

    it('the description is the dialog description', () => {
      render(<previews.ModalDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Create key' }))
      expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/shown once/i)
    })

    it('confirm variant: destructive confirm with no form to fill in', () => {
      render(<previews.ModalConfirmDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Delete key' }))
      const dialog = screen.getByRole('dialog', { name: 'Delete this key?' })
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAccessibleDescription(/Requests that use it will start failing immediately/)
      expect(within(dialog).queryByRole('textbox')).toBeNull()
      expect(within(dialog).getByRole('button', { name: 'Keep it' })).toBeEnabled()
      expect(within(dialog).getByRole('button', { name: 'Delete permanently' })).toBeEnabled()
      fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(screen.getByTestId('confirm-note')).toHaveTextContent('Deleted')
    })

    it('zh: Chinese title and buttons, English library close label', () => {
      render(<Zh><previews.ModalDemo /></Zh>)
      fireEvent.click(screen.getByRole('button', { name: '创建密钥' }))
      expect(screen.getByRole('dialog', { name: '创建 API 密钥' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '取消' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Close dialog' })).toBeInTheDocument()
    })
  })

  describe('SlideOverDrawer specifics', () => {
    it('shows the badge and subtitle and runs a footer action', () => {
      render(<previews.SlideOverDrawerDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Open request' }))
      const dialog = screen.getByRole('dialog')
      expect(within(dialog).getByText('Failed')).toBeInTheDocument()
      expect(dialog).toHaveAccessibleDescription(/atlas-m/)
      fireEvent.click(within(dialog).getByRole('button', { name: 'Retry' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(screen.getByTestId('drawer-note')).toHaveTextContent('Retry queued')
    })
  })

  describe('Pagination', () => {
    it('moves, disables the ends, marks the current page and shows the range', () => {
      render(<previews.PaginationDemo />)
      const nav = screen.getAllByRole('navigation', { name: 'Pagination' })[0]
      const prev = within(nav).getByRole('button', { name: 'Previous page' })
      expect(prev).toBeDisabled()
      expect(within(nav).getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page')
      fireEvent.click(within(nav).getByRole('button', { name: 'Next page' }))
      expect(within(nav).getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page')
      expect(nav).toHaveTextContent('11–20 of 78')
      fireEvent.click(within(nav).getByRole('button', { name: '8' }))
      expect(nav).toHaveTextContent('71–78 of 78')
      expect(within(nav).getByRole('button', { name: 'Next page' })).toBeDisabled()
      expect(screen.getByTestId('page')).toHaveTextContent('8')
    })

    it('without totals it shows no range', () => {
      render(<previews.PaginationDemo />)
      const navs = screen.getAllByRole('navigation', { name: 'Pagination' })
      expect(navs).toHaveLength(2)
      expect(navs[1]).not.toHaveTextContent(/ of /)
    })
  })

  describe('AlertBanner', () => {
    it('warning is role=alert, can be dismissed, and restored', () => {
      render(<previews.AlertBannerDemo />)
      expect(screen.getByRole('alert')).toHaveTextContent('Usage is at 92% of your monthly quota')
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
      expect(screen.queryByRole('alert')).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Show banner again' }))
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    it('the action runs', () => {
      render(<previews.AlertBannerDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }))
      expect(screen.getByTestId('banner-note')).toHaveTextContent('Upgrade')
    })

    it('tones: info and success are status, warning and danger are alert', () => {
      render(<previews.AlertBannerTones />)
      expect(screen.getAllByRole('status')).toHaveLength(2)
      expect(screen.getAllByRole('alert')).toHaveLength(2)
    })

    it('zh: Chinese title', () => {
      render(<Zh><previews.AlertBannerDemo /></Zh>)
      expect(screen.getByRole('alert')).toHaveTextContent('本月额度已用 92%')
    })
  })

  describe('MetricCard', () => {
    it('reads the direction to a screen reader and shows value and caption', () => {
      render(<previews.MetricCardDemo />)
      // The delta badge announces the direction as text; its icon is decorative.
      expect(screen.getAllByText(/^(Up|Down)$/)).toHaveLength(2)
      expect(screen.getByText('12.4%').parentElement).toHaveTextContent('Up12.4%')
      expect(screen.getByText('0.08 pt').parentElement).toHaveTextContent('Down0.08 pt')
      expect(screen.getByText('12.4%').parentElement?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      expect(screen.getByText('1.28M')).toBeInTheDocument()
      expect(screen.getAllByText('vs previous period')).toHaveLength(2)
      expect(screen.getByText('atlas-m')).toBeInTheDocument()
    })

    it('the range switch changes the numbers', () => {
      render(<previews.MetricCardDemo />)
      fireEvent.click(screen.getByRole('button', { name: '30 days' }))
      expect(screen.getByText('5.41M')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
    })
  })

  describe('UsageQuotaBar', () => {
    it('exposes a progressbar and follows the usage thresholds', () => {
      const { container } = render(<previews.UsageQuotaBarDemo />)
      const bar = screen.getByRole('progressbar', { name: 'Requests' })
      const fill = () => bar.firstElementChild as HTMLElement
      const percent = (value: string, width: string, text: string) => {
        expect(bar).toHaveAttribute('aria-valuenow', value)
        expect(bar).toHaveAttribute('aria-valuetext', text)
        expect(fill()).toHaveStyle({ width })
        expect(screen.getByText(`${value}%`)).toBeInTheDocument()
      }
      percent('40', '40%', '400K of 1M')
      fireEvent.click(screen.getByRole('button', { name: 'Use 40%' }))
      percent('80', '80%', '800K of 1M')
      fireEvent.click(screen.getByRole('button', { name: 'Use 15%' }))
      percent('95', '95%', '950K of 1M')
      fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
      percent('40', '40%', '400K of 1M')
      expect(container.querySelectorAll('[role=progressbar]').length).toBeGreaterThan(1)
    })

    it('clamps at 100% when usage exceeds the limit', () => {
      render(<previews.UsageQuotaBarDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Use 40%' }))
      fireEvent.click(screen.getByRole('button', { name: 'Use 40%' }))
      expect(screen.getByRole('progressbar', { name: 'Requests' })).toHaveAttribute('aria-valuenow', '100')
    })
  })

  describe('Breadcrumbs', () => {
    it('navigates: clicking an earlier crumb truncates the trail', () => {
      render(<previews.BreadcrumbsDemo />)
      const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
      expect(within(nav).getByText('Rotate key')).toHaveAttribute('aria-current', 'page')
      fireEvent.click(within(nav).getByRole('button', { name: 'API keys' }))
      expect(within(nav).getByText('API keys')).toHaveAttribute('aria-current', 'page')
      expect(within(nav).queryByText('Rotate key')).toBeNull()
      expect(screen.getByTestId('crumb')).toHaveTextContent('api-keys')
      fireEvent.click(screen.getByRole('button', { name: 'Reset trail' }))
      expect(within(nav).getByText('Rotate key')).toBeInTheDocument()
    })

    it('href crumbs are links', () => {
      render(<previews.BreadcrumbsLinks />)
      expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute('href', 'https://rodson.github.io/motet-ui/')
      expect(screen.getAllByRole('listitem')).toHaveLength(3)
    })
  })

  describe('EmptyState', () => {
    it('the action fills the list and deleting returns to the empty state', () => {
      render(<previews.EmptyStateDemo />)
      expect(screen.getByRole('heading', { name: 'No API keys yet' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Create key' }))
      expect(screen.queryByRole('heading', { name: 'No API keys yet' })).toBeNull()
      expect(screen.getByText('prod-server')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
      expect(screen.getByRole('heading', { name: 'No API keys yet' })).toBeInTheDocument()
    })

    it('variants: without an icon, or an action', () => {
      render(<previews.EmptyStateVariants />)
      expect(screen.getAllByRole('heading')).toHaveLength(2)
    })
  })

  describe('timers', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())
    it('leave none running after unmount', () => {
      for (const [name, Demo] of Object.entries(previews)) {
        const { unmount } = render(<Demo />)
        act(() => void vi.advanceTimersByTime(1000))
        unmount()
        expect(vi.getTimerCount(), name).toBe(0)
      }
    })
  })
})
