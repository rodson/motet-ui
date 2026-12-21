import type { PropDoc } from '@/components/docs/props-table'

/**
 * Console props, English. Names, types, defaults and `required` must match the
 * zh module and `packages/motet-ui/src/components/console/*.tsx`;
 * `tests/props-sources.test.tsx` enforces both. Only descriptions are prose.
 * `DataTableColumn`, `DataTableFilterPill`, `SelectOption`, `BreadcrumbItem`
 * and `MetricCardDelta` are documented in their component's page.
 */
export const PROPS: Record<string, PropDoc[]> = {
  AlertBanner: [
    { name: 'title', type: 'string', required: true, description: 'The headline. Always shown.' },
    { name: 'tone', type: "'info' | 'success' | 'warning' | 'danger'", default: "'info'", description: 'Picks the icon and colours. `warning` and `danger` render with `role="alert"`; `info` and `success` with `role="status"`.' },
    { name: 'description', type: 'string', description: 'A line of detail under the title.' },
    { name: 'action', type: 'ReactNode', description: 'Shown on the right, before the dismiss button. Usually a small `Button`.' },
    { name: 'dismissible', type: 'boolean', default: 'false', description: 'Shows a dismiss button. The banner does not hide itself: render it conditionally in `onDismiss`.' },
    { name: 'onDismiss', type: '() => void', description: 'Called when the dismiss button is clicked.' },
  ],
  Breadcrumbs: [
    { name: 'items', type: 'BreadcrumbItem[]', required: true, description: 'The trail, root first, each `{ id, label, href? }`. The last item is the current page.' },
    { name: 'onNavigate', type: '(id: string) => void', description: 'Makes crumbs without an `href` buttons that call this with the item `id`. Without it, such crumbs are plain text.' },
  ],
  DataTable: [
    { name: 'rows', type: 'T[]', required: true, description: 'The data, each row an object with a unique string `id`. Pass the rows you want shown: filter pills do not filter them for you.' },
    { name: 'columns', type: 'DataTableColumn<T>[]', required: true, description: 'Column definitions: `key`, `header`, `render`, and optionally `align`, `width`, `sortable` and `sortValue`.' },
    { name: 'searchPlaceholder', type: 'string', default: "'Search records…'", description: 'Placeholder of the search box, which is also its accessible name.' },
    { name: 'searchFilter', type: '(row: T, query: string) => boolean', description: 'Turns the search box on. Called for each row with the trimmed, lower-cased query. Without it no search box renders.' },
    { name: 'filters', type: 'DataTableFilterPill[]', description: 'Filter pills, each `{ value, label, count? }`. UI only: filter `rows` yourself in `onFilterChange`.' },
    { name: 'activeFilter', type: 'string', description: 'Active pill value, for controlled use.' },
    { name: 'defaultActiveFilter', type: 'string', default: "'all'", description: 'Initial pill value when uncontrolled.' },
    { name: 'onFilterChange', type: '(value: string) => void', description: 'Called when a pill is clicked, and with `\'all\'` when "Reset Filters" is pressed.' },
    { name: 'selectable', type: 'boolean', default: 'false', description: 'Adds a checkbox column with a select-all-on-this-page header checkbox.' },
    { name: 'selectedIds', type: 'string[]', description: 'Selected row ids, for controlled use. Selection spans pages and survives sorting.' },
    { name: 'defaultSelectedIds', type: 'string[]', description: 'Initial selection when uncontrolled.' },
    { name: 'onSelectionChange', type: '(ids: string[]) => void', description: 'Called with the new list of selected ids.' },
    { name: 'bulkActions', type: '(selectedIds: string[], clearSelection: () => void) => ReactNode', description: 'Renders buttons in the selection bar that appears while something is selected.' },
    { name: 'toolbarRight', type: 'ReactNode', description: 'Content at the right end of the toolbar, such as an export button.' },
    { name: 'density', type: "'comfortable' | 'compact'", default: "'comfortable'", description: 'Cell padding.' },
    { name: 'pageSize', type: 'number', default: '10', description: 'Rows per page. The built-in `Pagination` renders under the table.' },
    { name: 'page', type: 'number', description: 'Current page (1-based), for controlled use. Clamped to the available pages.' },
    { name: 'defaultPage', type: 'number', default: '1', description: 'Initial page when uncontrolled.' },
    { name: 'onPageChange', type: '(page: number) => void', description: 'Called when the page changes, including the reset to 1 caused by searching or picking a pill.' },
    { name: 'onRowClick', type: '(row: T) => void', description: 'Makes rows clickable and focusable (`tabindex="0"`); Enter on a focused row calls it too. Clicks inside the checkbox cell do not.' },
    { name: 'emptyState', type: 'ReactNode', description: 'Replaces the built-in "No matching records" state shown when no row is left.' },
  ],
  EmptyState: [
    { name: 'title', type: 'string', required: true, description: 'The heading, rendered as an `<h4>`.' },
    { name: 'icon', type: 'ReactNode', description: 'Shown in a rounded tile above the title. Decorative: hidden from assistive technology.' },
    { name: 'description', type: 'string', description: 'A sentence or two under the title.' },
    { name: 'action', type: 'ReactNode', description: 'Buttons shown under the description.' },
  ],
  MetricCard: [
    { name: 'label', type: 'string', required: true, description: 'What is measured.' },
    { name: 'value', type: 'ReactNode', required: true, description: 'The figure, formatted by you.' },
    { name: 'delta', type: 'MetricCardDelta', description: 'A change badge `{ value, direction, tone? }`. `tone` defaults to `success` for `up` and `danger` for `down`.' },
    { name: 'caption', type: 'ReactNode', description: 'Small monospace text under the value.' },
    { name: 'bars', type: 'number[]', description: 'Heights (0 to 100) of a decorative mini bar chart. Each bar is drawn at least 14% tall, and the last one is highlighted.' },
    { name: 'icon', type: 'ReactNode', description: 'Shown before the label. Decorative.' },
  ],
  Modal: [
    { name: 'open', type: 'boolean', required: true, description: 'Whether the dialog is shown. It is mounted only while open.' },
    { name: 'onClose', type: '() => void', required: true, description: 'Called on Escape, on a press on the backdrop and on the close button. You decide whether to close.' },
    { name: 'title', type: 'string', required: true, description: 'The heading, and the dialog\'s accessible name.' },
    { name: 'description', type: 'string', description: 'A line under the title, and the dialog\'s accessible description.' },
    { name: 'footer', type: 'ReactNode', description: 'A right-aligned action bar. Not rendered when absent.' },
    { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Maximum width: 24rem, 28rem or 36rem.' },
    { name: 'children', type: 'ReactNode', required: true, description: 'The body.' },
  ],
  Pagination: [
    { name: 'page', type: 'number', required: true, description: 'The current page, 1-based.' },
    { name: 'pageCount', type: 'number', required: true, description: 'How many pages there are. One numbered button is rendered for each.' },
    { name: 'onPageChange', type: '(page: number) => void', required: true, description: 'Called with the page to go to.' },
    { name: 'totalItems', type: 'number', description: 'Total item count. The "1–10 of 78" range shows only when this and `pageSize` are both given.' },
    { name: 'pageSize', type: 'number', description: 'Items per page, used for the range.' },
  ],
  Select: [
    { name: 'options', type: 'SelectOption[]', required: true, description: 'The choices, each `{ value, label, meta?, disabled? }`. A `disabled` option stays visible but cannot be chosen.' },
    { name: 'label', type: 'string', description: 'A visible label, linked to the button. Also names the listbox.' },
    { name: 'value', type: 'string', description: 'Selected option value, for controlled use.' },
    { name: 'defaultValue', type: 'string', description: 'Initial value when uncontrolled. Empty by default, which shows the placeholder.' },
    { name: 'onChange', type: '(value: string) => void', description: 'Called with the value of the chosen option.' },
    { name: 'placeholder', type: 'string', default: "'Select an option…'", description: 'Shown while no option matches `value`. Names the listbox when there is no `label`.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the button; the menu cannot open.' },
  ],
  SlideOverDrawer: [
    { name: 'open', type: 'boolean', required: true, description: 'Whether the drawer is shown. It is mounted only while open.' },
    { name: 'onClose', type: '() => void', required: true, description: 'Called on Escape, on a press on the backdrop and on the close button. You decide whether to close.' },
    { name: 'title', type: 'string', required: true, description: 'The heading, and the panel\'s accessible name.' },
    { name: 'subtitle', type: 'string', description: 'A monospace line under the title, and the panel\'s accessible description.' },
    { name: 'headerBadge', type: 'ReactNode', description: 'Shown next to the title, such as a status `Badge`.' },
    { name: 'footer', type: 'ReactNode', description: 'An action bar with its children spread to both ends. Not rendered when absent.' },
    { name: 'width', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Maximum width: 24rem, 28rem or 36rem.' },
    { name: 'side', type: "'left' | 'right'", default: "'right'", description: 'Which window edge the panel is anchored to; the backdrop aligns to the same side.' },
    { name: 'hideHeader', type: 'boolean', default: 'false', description: 'Hides the title row, its close button and the body padding. `title` still names the dialog, and the host supplies its own chrome.' },
    { name: 'backdropClassName', type: 'string', description: 'Extra classes for the portalled backdrop, merged with its default styling.' },
    { name: 'children', type: 'ReactNode', required: true, description: 'The body, which scrolls when it is taller than the panel.' },
  ],
  UsageQuotaBar: [
    { name: 'label', type: 'string', required: true, description: 'What is metered. Also the progressbar\'s accessible name.' },
    { name: 'used', type: 'number', required: true, description: 'Amount used.' },
    { name: 'limit', type: 'number', required: true, description: 'The quota. With a limit of 0 or less the bar is empty at 0%.' },
    { name: 'unit', type: 'string', description: 'Appended after the limit, such as `GB`.' },
    { name: 'formatValue', type: '(n: number) => string', default: 'formatCompact', description: 'Formats `used` and `limit`. The default is English compact notation (`1.2M`).' },
    { name: 'meta', type: 'ReactNode', description: 'A line under the bar, with the percentage at its right end. Not rendered when absent.' },
  ],
}
