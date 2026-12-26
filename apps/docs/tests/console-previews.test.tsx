import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as previews from '@/components/previews/console'
import { PlaygroundDemo, RequestLogDemo, TraceTimelineDemo } from '@/components/previews/console'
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

  describe('RequestLog demo', () => {
    // `id` is not a column: timestamps identify the rows.
    const logTimes = () =>
      screen
        .getAllByRole('row')
        .map((r) => /\d{2}:\d{2}:\d{2}/.exec(r.textContent ?? '')?.[0])
        .filter((time): time is string => Boolean(time))
    const statusChip = (name: string) =>
      document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!

    it('renders without throwing, in both locales', () => {
      expect(() => render(<RequestLogDemo />).unmount()).not.toThrow()
      expect(() => render(<Zh><RequestLogDemo /></Zh>).unmount()).not.toThrow()
    })

    it('draws all four statuses as an icon plus a text-token word, in one table', () => {
      const { container } = render(<RequestLogDemo />)
      expect(screen.getAllByRole('columnheader')).toHaveLength(6)
      expect(logTimes()).toEqual(['12:04:31', '12:04:33', '12:04:35', '12:04:36', '12:04:38'])
      for (const word of ['Success', 'Warning', 'Error', 'Running']) {
        const chip = statusChip(`Status: ${word}`)
        expect(chip).not.toBeNull()
        expect(within(chip).getByText(word).className).toContain('--mt-text-')
        expect(chip.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      }
      expect(container.querySelector('.motet-toolbar-row')).not.toBeNull()
    })

    it('filters from the one row above the table and reports row selection', () => {
      render(<RequestLogDemo />)
      const group = screen.getByRole('group', { name: 'Filter by status' })
      expect(group.closest('.motet-toolbar-row')).not.toBeNull()
      const all = within(group).getByRole('button', { name: 'All' })
      expect(all).toHaveAttribute('aria-pressed', 'true')
      const warning = within(group).getByRole('button', { name: 'Warning' })
      fireEvent.click(warning)
      expect(warning).toHaveAttribute('aria-pressed', 'true')
      expect(logTimes()).toEqual(['12:04:33'])
      fireEvent.click(within(group).getByRole('button', { name: 'Running' }))
      expect(logTimes()).toEqual(['12:04:36'])
      fireEvent.click(all)
      expect(logTimes()).toHaveLength(5)

      const errorRow = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('12:04:35'))!
      fireEvent.click(errorRow)
      expect(errorRow).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByText('429 Too Many Requests')).toBeInTheDocument()
      expect(screen.getByTestId('request-log-note')).toHaveTextContent('req-3')
      const runningRow = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('12:04:36'))!
      fireEvent.keyDown(runningRow, { key: 'Enter' })
      expect(screen.getByTestId('request-log-note')).toHaveTextContent('req-4')
    })

    it('clears the stale caption when a filter hides the selected row', () => {
      render(<RequestLogDemo />)
      const group = screen.getByRole('group', { name: 'Filter by status' })
      const errorRow = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('12:04:35'))!
      fireEvent.click(errorRow)
      expect(screen.getByTestId('request-log-note')).toHaveTextContent('req-3')
      fireEvent.click(within(group).getByRole('button', { name: 'Warning' }))
      expect(logTimes()).toEqual(['12:04:33'])
      expect(errorRow).not.toBeInTheDocument()
      expect(screen.getByTestId('request-log-note')).not.toHaveTextContent('req-3')
      expect(screen.getByTestId('request-log-note')).toHaveTextContent('Select a row to see its detail.')
      const warningRow = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('12:04:33'))!
      fireEvent.click(warningRow)
      expect(screen.getByText('Approaching the rate limit')).toBeInTheDocument()
    })

    it('zh: Chinese filter row, columns, status words and detail', () => {
      const { container } = render(<Zh><RequestLogDemo /></Zh>)
      expect(screen.getByRole('group', { name: '按状态筛选' })).toBeInTheDocument()
      expect(screen.getByRole('columnheader', { name: '时间' })).toBeInTheDocument()
      const chip = statusChip('状态: 失败')
      expect(within(chip).getByText('失败').className).toContain('--mt-text-')
      fireEvent.click(within(screen.getByRole('group', { name: '按状态筛选' })).getByRole('button', { name: '警告' }))
      expect(logTimes()).toEqual(['12:04:33'])
      expect(screen.queryByRole('button', { name: 'All' })).toBeNull()
      expect(container.textContent).toContain('状态')

      const warningRow = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('12:04:33'))!
      fireEvent.click(warningRow)
      expect(screen.getByText('详情')).toBeInTheDocument()
      expect(screen.getByText('接近速率限制')).toBeInTheDocument()
      expect(container.textContent).not.toContain('Approaching the rate limit')
      // Technical identifiers and protocol text stay in Latin script in both locales.
      fireEvent.click(within(screen.getByRole('group', { name: '按状态筛选' })).getByRole('button', { name: '全部' }))
      expect(screen.getByTestId('request-log-note')).toHaveTextContent('选中一行可查看详情。')
      const errorRow = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('12:04:35'))!
      fireEvent.click(errorRow)
      expect(screen.getByText('429 Too Many Requests')).toBeInTheDocument()
    })
  })

  describe('TraceTimeline demo', () => {
    const hit = (container: HTMLElement, id: string) =>
      container.querySelector<HTMLElement>(`[data-mt-hit-id="${id}"]`)!

    it('renders without throwing, in both locales', () => {
      expect(() => render(<TraceTimelineDemo />).unmount()).not.toThrow()
      expect(() => render(<Zh><TraceTimelineDemo /></Zh>).unmount()).not.toThrow()
    })

    it('draws one neutral bar per span on one shared axis, with status icon plus text', () => {
      const { container } = render(<TraceTimelineDemo />)
      expect(container.querySelectorAll('[data-mt-span-id]')).toHaveLength(4)
      expect(container.querySelectorAll('[data-mt-hit-id]')).toHaveLength(4)
      expect(container.querySelector('[data-mt-axis]')).not.toBeNull()
      expect(container.querySelectorAll('[data-mt-gridline]').length).toBeGreaterThan(0)
      expect(container.querySelector('[data-mt-legend]')).toBeNull()
      expect(container.querySelectorAll('[data-mt-direct-label]')).toHaveLength(1)
      expect(screen.getByTestId('trace-timeline-hint')).toHaveTextContent('Hover or focus a bar')
      for (const word of ['Done', 'Error', 'Running']) {
        const chip = container.querySelector<HTMLElement>(`[aria-label="Status: ${word}"]`)!
        expect(within(chip).getByText(word).className).toContain('--mt-text-')
        expect(chip.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      }
      const group = screen.getByRole('group', { name: 'View' })
      expect(group.closest('.motet-toolbar-row')).not.toBeNull()
    })

    it('shows the same values-first tooltip on hover and on keyboard focus', () => {
      const { container } = render(<TraceTimelineDemo />)
      const mark = hit(container, 'model')
      expect(screen.queryByRole('tooltip')).toBeNull()
      fireEvent.mouseEnter(mark)
      const tooltip = screen.getByRole('tooltip')
      const text = tooltip.textContent ?? ''
      expect(text).toContain('420 ms')
      expect(text).toContain('120 ms')
      expect(text).toContain('Model')
      expect(text).toContain('Running')
      expect(text).toContain('gpt-4o')
      expect((tooltip.textContent ?? '').indexOf('420 ms')).toBeLessThan((tooltip.textContent ?? '').indexOf('Model'))
      expect(mark.getAttribute('aria-describedby')).toBe(tooltip.id)
      fireEvent.mouseLeave(mark)
      expect(screen.queryByRole('tooltip')).toBeNull()
      act(() => mark.focus())
      expect(screen.getByRole('tooltip').textContent).toBe(text)
      fireEvent.blur(mark)
      expect(screen.queryByRole('tooltip')).toBeNull()
    })

    it('switches to the table twin and back, with every value readable as text', () => {
      const { container } = render(<TraceTimelineDemo />)
      const group = screen.getByRole('group', { name: 'View' })
      fireEvent.click(within(group).getByRole('button', { name: 'Table' }))
      expect(screen.getByTestId('trace-timeline-note')).toHaveTextContent('Table')
      expect(container.querySelectorAll('[data-mt-span-id]')).toHaveLength(0)
      const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
      expect(rows).toHaveLength(4)
      for (const [label, start, duration, meta] of [
        ['Retrieve', '0 ms', '120 ms', 'docs'],
        ['Model', '120 ms', '420 ms', 'gpt-4o'],
        ['Tool call', '260 ms', '180 ms', 'timeout'],
        ['Render', '860 ms', '90 ms', '—'],
      ]) {
        const row = rows.find((r) => within(r).queryByText(label))!
        expect(within(row).getByText(start)).toBeInTheDocument()
        expect(within(row).getByText(duration)).toBeInTheDocument()
        expect(within(row).getByText(meta)).toBeInTheDocument()
      }
      fireEvent.click(within(group).getByRole('button', { name: 'Chart' }))
      expect(screen.queryByRole('table')).toBeNull()
      expect(container.querySelectorAll('[data-mt-span-id]')).toHaveLength(4)
    })

    it('reports selection from a mark and from a keyboard-selected table row', () => {
      const { container } = render(<TraceTimelineDemo />)
      fireEvent.click(hit(container, 'tool'))
      expect(hit(container, 'tool')).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByTestId('trace-timeline-note')).toHaveTextContent('tool')
      fireEvent.click(within(screen.getByRole('group', { name: 'View' })).getByRole('button', { name: 'Table' }))
      const row = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('Render'))!
      fireEvent.keyDown(row, { key: 'Enter' })
      expect(screen.getByTestId('trace-timeline-note')).toHaveTextContent('render')
      const toolRow = within(screen.getByRole('table')).getAllByRole('row').find((r) => r.textContent?.includes('Tool call'))!
      fireEvent.keyDown(toolRow, { key: ' ' })
      expect(screen.getByTestId('trace-timeline-note')).toHaveTextContent('tool')
    })

    it('zh: Chinese view buttons, span labels, status words and hint', () => {
      const { container } = render(<Zh><TraceTimelineDemo /></Zh>)
      expect(screen.getByRole('group', { name: '视图' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '表格' })).toBeInTheDocument()
      expect(container.textContent).toContain('工具调用')
      expect(container.querySelector('[aria-label="状态: 失败"]')).not.toBeNull()
      expect(screen.getByTestId('trace-timeline-hint')).toHaveTextContent('悬停或聚焦')
      expect(screen.queryByRole('button', { name: 'Chart' })).toBeNull()
    })
  })

  describe('Playground demo', () => {
    const shell = () => screen.getByRole('region', { name: 'Prompt playground' })
    const statusChip = (name: string) => document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!

    it('renders without throwing, in both locales', () => {
      expect(() => render(<PlaygroundDemo />).unmount()).not.toThrow()
      expect(() => render(<Zh><PlaygroundDemo /></Zh>).unmount()).not.toThrow()
    })

    it('shows the host-owned slots and an icon plus text-token status word', () => {
      render(<PlaygroundDemo />)
      expect(shell()).toBeInTheDocument()
      expect(screen.getByRole('region', { name: 'Output' })).toBeInTheDocument()
      expect(screen.getByTestId('playground-controls')).toHaveTextContent('atlas-m')
      expect(screen.getByTestId('playground-output')).toHaveTextContent('200 OK')
      const chip = statusChip('Status: Idle')
      expect(chip).toHaveAttribute('role', 'status')
      expect(chip).toHaveAttribute('aria-live', 'polite')
      expect(screen.getByRole('status', { name: 'Status: Idle' })).toBe(chip)
      expect(within(chip).getByText('Idle').className).toContain('--mt-text-')
      expect(chip.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    })

    it('covers idle/running/done/error from one row above the shell, leaving the slots alone', () => {
      render(<PlaygroundDemo />)
      const group = screen.getByRole('group', { name: 'Status' })
      expect(group.closest('[role="region"]')).toBeNull()
      for (const word of ['Idle', 'Running', 'Done', 'Error']) {
        const button = within(group).getByRole('button', { name: word })
        fireEvent.click(button)
        expect(button).toHaveAttribute('aria-pressed', 'true')
        expect(statusChip(`Status: ${word}`)).not.toBeNull()
        expect(within(statusChip(`Status: ${word}`)).getByText(word).className).toContain('--mt-text-')
        expect(screen.getByTestId('playground-controls')).toHaveTextContent('atlas-m')
        expect(screen.getByTestId('playground-output')).toHaveTextContent('200 OK')
      }
      fireEvent.click(within(group).getByRole('button', { name: 'Running' }))
      expect(screen.getByRole('region', { name: 'Output' })).toHaveAttribute('aria-busy', 'true')
      expect(shell()).not.toHaveAttribute('aria-busy')
      expect(statusChip('Status: Running')).toHaveAttribute('role', 'status')
      expect(statusChip('Status: Running')).toHaveAttribute('aria-live', 'polite')
    })

    it('reports Run and Reset clicks without any work of its own', () => {
      render(<PlaygroundDemo />)
      expect(screen.getByTestId('playground-note')).toHaveTextContent('No action yet.')
      fireEvent.click(screen.getByRole('button', { name: 'Run' }))
      expect(screen.getByTestId('playground-note')).toHaveTextContent('Run clicked')
      expect(statusChip('Status: Running')).not.toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
      expect(screen.getByTestId('playground-note')).toHaveTextContent('Reset clicked')
      expect(statusChip('Status: Idle')).not.toBeNull()
    })

    it('zh: Chinese status words, slot labels and action names', () => {
      render(<Zh><PlaygroundDemo /></Zh>)
      expect(screen.getByRole('region', { name: '提示词试验台' })).toBeInTheDocument()
      expect(screen.getByRole('region', { name: '输出' })).toBeInTheDocument()
      const group = screen.getByRole('group', { name: '状态' })
      fireEvent.click(within(group).getByRole('button', { name: '已完成' }))
      expect(statusChip('状态: 已完成')).not.toBeNull()
      fireEvent.click(screen.getByRole('button', { name: '运行' }))
      expect(screen.getByTestId('playground-note')).toHaveTextContent('已点击运行')
      expect(screen.queryByRole('button', { name: 'Run' })).toBeNull()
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
