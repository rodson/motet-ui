import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { DataTable, type DataTableColumn } from '@/components/console/data-table'
import { Select } from '@/components/console/select'
import { Pagination } from '@/components/console/pagination'
import { Breadcrumbs } from '@/components/console/breadcrumbs'
import { EmptyState } from '@/components/console/empty-state'
import { MotetProvider } from '@/components/foundation/provider'
import type { MotetLabels } from '@/lib/motet-labels'

interface Row {
  id: string
  name: string
  count: number
}
const rows: Row[] = [
  { id: 'r1', name: 'Charlie', count: 3 },
  { id: 'r2', name: 'Alpha', count: 1 },
  { id: 'r3', name: 'Bravo', count: 2 },
]
const columns: DataTableColumn<Row>[] = [
  { key: 'name', header: 'Name', sortable: true, sortValue: (r) => r.name, render: (r) => r.name },
  { key: 'count', header: 'Count', align: 'right', render: (r) => String(r.count) },
]
const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).queryByText(/Alpha|Bravo|Charlie/)?.textContent)

describe('DataTable', () => {
  it('layout="wrap" fits the frame and wraps cells; default still scrolls', () => {
    const { container, rerender } = render(<DataTable rows={rows} columns={columns} />)
    const scrollFrame = () => screen.getByRole('grid').parentElement as HTMLElement
    const firstCell = () => container.querySelector('td') as HTMLElement

    expect(scrollFrame()).toHaveClass('overflow-x-auto')
    expect(screen.getByRole('grid')).not.toHaveClass('table-fixed')
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveClass('whitespace-nowrap')
    expect(firstCell()).toHaveClass('whitespace-nowrap')

    rerender(<DataTable rows={rows} columns={[{ ...columns[0], width: '6rem' }]} layout="wrap" />)
    expect(scrollFrame()).toHaveClass('overflow-hidden')
    expect(scrollFrame()).not.toHaveClass('overflow-x-auto')
    expect(screen.getByRole('grid')).toHaveClass('table-fixed')
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveClass('whitespace-normal', 'wrap-anywhere')
    expect(screen.getByRole('columnheader', { name: /Name/ }).getAttribute('style')).toContain('width: 6rem')
    expect(firstCell()).toHaveClass('whitespace-normal', 'wrap-anywhere')
    expect(firstCell()).not.toHaveClass('break-words')
    expect(within(screen.getByRole('columnheader', { name: /Name/ })).getByRole('button')).toBeInTheDocument()
  })

  it('layout="wrap" keeps the empty state and the pager', () => {
    const { unmount } = render(<DataTable rows={[]} columns={columns} layout="wrap" />)
    expect(screen.getByText('No matching records')).toBeInTheDocument()
    expect(screen.queryByRole('grid')).toBeNull()
    unmount()

    const many = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: `Name ${i}`, count: i }))
    render(<DataTable rows={many} columns={columns} layout="wrap" pageSize={10} />)
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
  })

  it('sorts by a sortable header and toggles aria-sort', async () => {
    const user = userEvent.setup()
    render(<DataTable rows={rows} columns={columns} />)
    const th = screen.getByRole('columnheader', { name: /Name/ })
    expect(th).toHaveAttribute('aria-sort', 'none')
    await user.click(within(th).getByRole('button'))
    expect(th).toHaveAttribute('aria-sort', 'ascending')
    expect(names()).toEqual(['Alpha', 'Bravo', 'Charlie'])
    await user.click(within(th).getByRole('button'))
    expect(th).toHaveAttribute('aria-sort', 'descending')
    expect(names()).toEqual(['Charlie', 'Bravo', 'Alpha'])
    await user.click(within(th).getByRole('button'))
    expect(th).toHaveAttribute('aria-sort', 'none')
    expect(names()).toEqual(['Charlie', 'Alpha', 'Bravo'])
    expect(screen.getByRole('columnheader', { name: 'Count' })).not.toHaveAttribute('aria-sort')
  })

  it('renders the empty state with zero rows', () => {
    render(<DataTable rows={[]} columns={columns} />)
    expect(screen.getByText('No matching records')).toBeInTheDocument()
    expect(screen.queryByRole('grid')).toBeNull()
  })

  it('renders a custom emptyState', () => {
    render(<DataTable rows={[]} columns={columns} emptyState={<p>Nothing here</p>} />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  it('shows the search box only with searchFilter and narrows rows', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<DataTable rows={rows} columns={columns} />)
    expect(screen.queryByRole('textbox')).toBeNull()
    rerender(
      <DataTable
        rows={rows}
        columns={columns}
        searchFilter={(r, q) => r.name.toLowerCase().includes(q)}
      />,
    )
    await user.type(screen.getByRole('textbox'), 'bra')
    expect(names()).toEqual(['Bravo'])
    await user.type(screen.getByRole('textbox'), 'zzz')
    expect(screen.getByText('No matching records')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset Filters' }))
    expect(names()).toHaveLength(3)
  })

  it('uses provider labels for clear search and the empty state', async () => {
    const user = userEvent.setup()
    const labels: MotetLabels = { clearSearch: '清除搜索', noMatchingRecords: '没有匹配的记录' }
    const first = render(
      <MotetProvider labels={labels}>
        <DataTable
          rows={rows}
          columns={columns}
          searchFilter={(r, q) => r.name.toLowerCase().includes(q)}
        />
      </MotetProvider>,
    )
    await user.type(screen.getByRole('textbox'), 'b')
    expect(screen.getByRole('button', { name: '清除搜索' })).toBeInTheDocument()
    await user.type(screen.getByRole('textbox'), 'zzz')
    expect(screen.getByText('没有匹配的记录')).toBeInTheDocument()
    first.unmount()

    // A custom emptyState still wins over the provider label.
    const custom = render(
      <MotetProvider labels={labels}>
        <DataTable rows={[]} columns={columns} emptyState={<p>Nothing here</p>} />
      </MotetProvider>,
    )
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    expect(screen.queryByText('没有匹配的记录')).toBeNull()
    custom.unmount()

    // Non-string provider labels keep the English aria-label and title.
    const nonString = render(
      <MotetProvider labels={{ clearSearch: <strong>清除</strong>, noMatchingRecords: <strong>没有记录</strong> }}>
        <DataTable
          rows={rows}
          columns={columns}
          searchFilter={(r, q) => r.name.toLowerCase().includes(q)}
        />
      </MotetProvider>,
    )
    await user.type(screen.getByRole('textbox'), 'b')
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument()
    await user.type(screen.getByRole('textbox'), 'zzz')
    expect(screen.getByText('No matching records')).toBeInTheDocument()
    nonString.unmount()

    // A partial labels object leaves the omitted key English.
    render(
      <MotetProvider labels={{ noMatchingRecords: '没有匹配的记录' }}>
        <DataTable rows={[]} columns={columns} />
      </MotetProvider>,
    )
    expect(screen.getByText('没有匹配的记录')).toBeInTheDocument()
  })

  it('filter pills report changes and mark the active one', async () => {
    const user = userEvent.setup()
    const onFilterChange = vi.fn()
    render(
      <DataTable
        rows={rows}
        columns={columns}
        filters={[
          { value: 'all', label: 'All', count: 3 },
          { value: 'x', label: 'Active' },
        ]}
        defaultActiveFilter="all"
        onFilterChange={onFilterChange}
      />,
    )
    const active = screen.getByRole('button', { name: /Active/ })
    expect(screen.getByRole('button', { name: /All/ })).toHaveAttribute('aria-pressed', 'true')
    await user.click(active)
    expect(onFilterChange).toHaveBeenCalledWith('x')
    expect(active).toHaveAttribute('aria-pressed', 'true')
  })

  it('selects rows with an indeterminate select-all, without firing onRowClick', async () => {
    const user = userEvent.setup()
    const onRowClick = vi.fn()
    const onSelectionChange = vi.fn()
    render(
      <DataTable
        rows={rows}
        columns={columns}
        selectable
        onRowClick={onRowClick}
        onSelectionChange={onSelectionChange}
        bulkActions={(ids) => <span>{ids.length} bulk</span>}
      />,
    )
    const all = screen.getByRole('checkbox', { name: 'Select all rows on this page' })
    // aria-selected is exposed on rows of a grid, not of a plain table.
    expect(screen.getByRole('grid')).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getAllByRole('row').slice(1).every((row) => row.hasAttribute('aria-selected'))).toBe(true)
    expect(all).toHaveAttribute('aria-checked', 'false')
    await user.click(screen.getByRole('checkbox', { name: 'Select row r1' }))
    expect(onRowClick).not.toHaveBeenCalled()
    expect(onSelectionChange).toHaveBeenLastCalledWith(['r1'])
    expect(all).toHaveAttribute('aria-checked', 'mixed')
    expect(screen.getByText('1 bulk')).toBeInTheDocument()
    await user.click(all)
    expect(onSelectionChange).toHaveBeenLastCalledWith(['r1', 'r2', 'r3'])
    expect(all).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onSelectionChange).toHaveBeenLastCalledWith([])
    expect(all).toHaveAttribute('aria-checked', 'false')
  })

  it('activates rows by click and Enter', async () => {
    const user = userEvent.setup()
    const onRowClick = vi.fn()
    render(<DataTable rows={rows} columns={columns} onRowClick={onRowClick} />)
    const row = screen.getByText('Alpha').closest('tr')!
    await user.click(row)
    expect(onRowClick).toHaveBeenCalledWith(rows[1])
    row.focus()
    await user.keyboard('{Enter}')
    expect(onRowClick).toHaveBeenCalledTimes(2)
  })

  it('pages client-side and honours controlled page', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<DataTable rows={rows} columns={columns} pageSize={2} onPageChange={onPageChange} />)
    expect(names()).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onPageChange).toHaveBeenCalledWith(2)
    expect(names()).toEqual(['Bravo'])
  })

  it('merges className and rest props on the root', () => {
    const { container } = render(
      <DataTable rows={rows} columns={columns} className="custom" data-x="1" />,
    )
    expect(container.firstElementChild).toHaveClass('custom')
    expect(container.firstElementChild).toHaveAttribute('data-x', '1')
  })

  it('has no axe violations', async () => {
    const { container } = render(
      <DataTable rows={rows} columns={columns} selectable onRowClick={() => {}} />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('Select', () => {
  const options = [
    { value: 'a', label: 'Alpha', meta: 'm1' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ]

  it('is labelled, shows the placeholder and the selected label', () => {
    const { unmount } = render(<Select label="Region" options={options} />)
    expect(screen.getByRole('button', { name: /Region/ })).toHaveAttribute('aria-haspopup', 'listbox')
    expect(screen.getByRole('button', { name: /Region/ })).toHaveTextContent('Select an option')
    unmount()
    render(<Select label="Region" options={options} defaultValue="b" />)
    expect(screen.getByRole('button', { name: /Region/ })).toHaveTextContent('Beta')
  })

  it('selects with the keyboard and closes', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Select label="Region" options={options} onChange={onChange} />)
    await user.tab()
    await user.keyboard('{Enter}')
    const list = await screen.findByRole('listbox')
    await waitFor(() => expect(list).toHaveFocus())
    const opts = screen.getAllByRole('option')
    expect(list).toHaveAttribute('aria-activedescendant', opts[0]!.id)
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', opts[2]!.id)
    await user.keyboard('{Home}{End}{Home}{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('b')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByRole('button', { name: /Region/ })).toHaveFocus()
    expect(screen.getByRole('button', { name: /Region/ })).toHaveTextContent('Beta')
  })

  it('closes on Escape and outside click, and selects by click', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Select label="Region" options={options} />
        <button>outside</button>
      </>,
    )
    await user.click(screen.getByRole('button', { name: /Region/ }))
    await screen.findByRole('listbox')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.click(screen.getByRole('button', { name: /Region/ }))
    await screen.findByRole('listbox')
    await user.click(screen.getByRole('button', { name: 'outside' }))
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.click(screen.getByRole('button', { name: /Region/ }))
    await user.click(await screen.findByRole('option', { name: /Gamma/ }))
    expect(screen.getByRole('button', { name: /Region/ })).toHaveTextContent('Gamma')
  })

  it('does not open when disabled; merges className on the root', () => {
    const { container } = render(<Select options={options} disabled className="custom" />)
    expect(container.firstElementChild).toHaveClass('custom')
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('has no axe violations when closed', async () => {
    const { container } = render(<Select label="Region" options={options} />)
    expect(await axe(container)).toHaveNoViolations()
  })

  const gated = [
    { value: 'a', label: 'Alpha', disabled: true },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma', disabled: true },
    { value: 'd', label: 'Delta' },
  ]

  it('keeps disabled options visible but unselectable', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Select label="Region" options={gated} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Region/ }))
    const list = await screen.findByRole('listbox')
    const opts = screen.getAllByRole('option')
    expect(opts[0]).toHaveAttribute('aria-disabled', 'true')
    expect(opts[2]).toHaveAttribute('aria-disabled', 'true')
    expect(list).toHaveAttribute('aria-activedescendant', opts[1]!.id)

    await user.click(opts[0]!)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('skips disabled options in keyboard navigation', async () => {
    const user = userEvent.setup()
    render(<Select label="Region" options={gated} />)
    await user.click(screen.getByRole('button', { name: /Region/ }))
    const list = await screen.findByRole('listbox')
    const opts = screen.getAllByRole('option')
    await user.keyboard('{Home}')
    expect(list).toHaveAttribute('aria-activedescendant', opts[1]!.id)
    await user.keyboard('{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', opts[3]!.id)
    await user.keyboard('{ArrowDown}')
    expect(list).toHaveAttribute('aria-activedescendant', opts[1]!.id)
    await user.keyboard('{ArrowUp}')
    expect(list).toHaveAttribute('aria-activedescendant', opts[3]!.id)
    await user.keyboard('{End}')
    expect(list).toHaveAttribute('aria-activedescendant', opts[3]!.id)
  })

  it('has no active option when every option is disabled', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const allDisabled = gated.map((option) => ({ ...option, disabled: true }))
    render(<Select label="Region" options={allDisabled} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Region/ }))
    const list = await screen.findByRole('listbox')
    expect(list).not.toHaveAttribute('aria-activedescendant')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('Pagination', () => {
  it('renders nav, current page, range text and disabled ends', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(
      <Pagination page={1} pageCount={5} onPageChange={onPageChange} totalItems={42} pageSize={10} />,
    )
    const nav = screen.getByRole('navigation', { name: 'Pagination' })
    expect(nav).toHaveTextContent('1–10 of 42')
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('uses provider labels for the previous and next page buttons', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    const first = render(
      <MotetProvider labels={{ previousPage: '上一页', nextPage: '下一页' }}>
        <Pagination page={2} pageCount={3} onPageChange={onPageChange} />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '上一页' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '下一页' }))
    expect(onPageChange).toHaveBeenCalledWith(3)
    first.unmount()

    // A host aria-label still names the nav, and partial/non-string labels fall back.
    const partial = render(
      <MotetProvider labels={{ nextPage: '下一页' }}>
        <Pagination page={2} pageCount={3} onPageChange={() => {}} aria-label="Host navigation" />
      </MotetProvider>,
    )
    expect(screen.getByRole('navigation', { name: 'Host navigation' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '下一页' })).toBeInTheDocument()
    partial.unmount()

    render(
      <MotetProvider labels={{ previousPage: <strong>上一页</strong>, nextPage: <strong>下一页</strong> }}>
        <Pagination page={2} pageCount={3} onPageChange={() => {}} />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument()
  })

  it('omits range text without totals and disables next on the last page', () => {
    const { container } = render(
      <Pagination page={3} pageCount={3} onPageChange={() => {}} className="custom" />,
    )
    expect(container.firstElementChild).toHaveClass('custom')
    expect(container).not.toHaveTextContent('of')
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })
})

describe('Breadcrumbs', () => {
  it('renders an ordered list with the last item as current', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(
      <Breadcrumbs
        onNavigate={onNavigate}
        items={[
          { id: 'home', label: 'Home', href: '/' },
          { id: 'proj', label: 'Projects' },
          { id: 'cur', label: 'Current' },
        ]}
      />,
    )
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(nav).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    await user.click(screen.getByRole('button', { name: 'Projects' }))
    expect(onNavigate).toHaveBeenCalledWith('proj')
    const current = screen.getByText('Current')
    expect(current).toHaveAttribute('aria-current', 'page')
    expect(current.closest('button, a')).toBeNull()
  })

  it('renders plain text without href or onNavigate; merges className', () => {
    const { container } = render(
      <Breadcrumbs className="custom" items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} />,
    )
    expect(container.firstElementChild).toHaveClass('custom')
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('EmptyState', () => {
  it('renders title, description and action; merges className', async () => {
    const { container } = render(
      <EmptyState title="Nothing" description="Add one" action={<button>Add</button>} className="custom" />,
    )
    expect(container.firstElementChild).toHaveClass('custom')
    expect(screen.getByText('Nothing')).toBeInTheDocument()
    expect(screen.getByText('Add one')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('DataTable controlled', () => {
  it('follows controlled selectedIds', async () => {
    const user = userEvent.setup()
    function Host() {
      const [ids, setIds] = useState<string[]>(['r2'])
      return <DataTable rows={rows} columns={columns} selectable selectedIds={ids} onSelectionChange={setIds} />
    }
    render(<Host />)
    expect(screen.getByRole('checkbox', { name: 'Select row r2' })).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('checkbox', { name: 'Select row r2' }))
    expect(screen.getByRole('checkbox', { name: 'Select row r2' })).toHaveAttribute('aria-checked', 'false')
  })
})

describe('console boundary guards', () => {
  it('falls back to a usable page size instead of an infinite page count', () => {
    expect(() => render(<DataTable rows={rows} columns={columns} pageSize={0} />)).not.toThrow()
    expect(screen.getByText('Charlie')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('does not build an infinite page list from a non-finite pageCount', () => {
    expect(() =>
      render(<Pagination page={1} pageCount={Infinity} onPageChange={() => {}} />),
    ).not.toThrow()
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1' })).toBeNull()
  })

  it('reports the reset to page 1 once while the reader types a query', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(
      <DataTable
        rows={rows}
        columns={columns}
        pageSize={2}
        defaultPage={2}
        onPageChange={onPageChange}
        searchFilter={(r, q) => r.name.toLowerCase().includes(q)}
      />,
    )
    await user.type(screen.getByRole('textbox'), 'bra')
    expect(onPageChange).toHaveBeenCalledTimes(1)
    expect(onPageChange).toHaveBeenCalledWith(1)
  })
})

describe('DataTable controlled search and sort', () => {
  it('takes its query from the host and reports each change', async () => {
    const user = userEvent.setup()
    const onQueryChange = vi.fn()
    const { rerender } = render(
      <DataTable
        rows={rows}
        columns={columns}
        query=""
        onQueryChange={onQueryChange}
        searchFilter={(r, q) => r.name.toLowerCase().includes(q)}
      />,
    )
    await user.type(screen.getByRole('textbox'), 'b')
    expect(onQueryChange).toHaveBeenLastCalledWith('b')
    expect(names()).toEqual(['Charlie', 'Alpha', 'Bravo'])

    rerender(
      <DataTable
        rows={rows}
        columns={columns}
        query="bra"
        onQueryChange={onQueryChange}
        searchFilter={(r, q) => r.name.toLowerCase().includes(q)}
      />,
    )
    expect(names()).toEqual(['Bravo'])
  })

  it('reports sort transitions and honours a controlled sortKey', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()
    const { rerender } = render(
      <DataTable rows={rows} columns={columns} defaultSortKey="name" onSortChange={onSortChange} />,
    )
    expect(names()).toEqual(['Alpha', 'Bravo', 'Charlie'])
    const header = screen.getByRole('columnheader', { name: /Name/ })
    await user.click(within(header).getByRole('button'))
    expect(onSortChange).toHaveBeenLastCalledWith('name', 'desc')
    expect(names()).toEqual(['Charlie', 'Bravo', 'Alpha'])

    rerender(<DataTable rows={rows} columns={columns} sortKey={null} onSortChange={onSortChange} />)
    expect(header).toHaveAttribute('aria-sort', 'none')
    expect(names()).toEqual(['Charlie', 'Alpha', 'Bravo'])
  })
})
