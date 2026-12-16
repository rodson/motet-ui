import type { PropDoc } from '@/components/docs/props-table'

/**
 * Console 组件属性（中文）。名称、类型、默认值与 `required` 必须与 en 模块以及
 * `packages/motet-ui/src/components/console/*.tsx` 一致，由
 * `tests/props-sources.test.tsx` 校验；只有描述是文字。
 * `DataTableColumn`、`DataTableFilterPill`、`SelectOption`、`BreadcrumbItem`
 * 与 `MetricCardDelta` 写在各自组件的页面内。
 */
export const PROPS: Record<string, PropDoc[]> = {
  AlertBanner: [
    { name: 'title', type: 'string', required: true, description: '标题，始终显示。' },
    { name: 'tone', type: "'info' | 'success' | 'warning' | 'danger'", default: "'info'", description: '决定图标与配色。`warning` 和 `danger` 使用 `role="alert"`，`info` 和 `success` 使用 `role="status"`。' },
    { name: 'description', type: 'string', description: '标题下方的一行说明。' },
    { name: 'action', type: 'ReactNode', description: '显示在右侧、关闭按钮之前，通常是一个小号 `Button`。' },
    { name: 'dismissible', type: 'boolean', default: 'false', description: '显示关闭按钮。横幅不会自行隐藏，请在 `onDismiss` 中控制它是否渲染。' },
    { name: 'onDismiss', type: '() => void', description: '点击关闭按钮时调用。' },
  ],
  Breadcrumbs: [
    { name: 'items', type: 'BreadcrumbItem[]', required: true, description: '路径，根在前，每项为 `{ id, label, href? }`。最后一项是当前页。' },
    { name: 'onNavigate', type: '(id: string) => void', description: '让没有 `href` 的路径项成为按钮，点击时以该项的 `id` 调用。不设置时，这类路径项只是纯文本。' },
  ],
  DataTable: [
    { name: 'rows', type: 'T[]', required: true, description: '数据，每行是带唯一字符串 `id` 的对象。请传入你想显示的行：筛选标签不会替你过滤 `rows`。' },
    { name: 'columns', type: 'DataTableColumn<T>[]', required: true, description: '列定义：`key`、`header`、`render`，以及可选的 `align`、`width`、`sortable` 和 `sortValue`。' },
    { name: 'searchPlaceholder', type: 'string', default: "'Search records…'", description: '搜索框的占位文字，同时也是它的无障碍名称。' },
    { name: 'searchFilter', type: '(row: T, query: string) => boolean', description: '启用搜索框。对每一行调用，参数是去除首尾空格并转为小写的查询词。不设置则不渲染搜索框。' },
    { name: 'filters', type: 'DataTableFilterPill[]', description: '筛选标签，每项为 `{ value, label, count? }`。仅是界面：请在 `onFilterChange` 里自行过滤 `rows`。' },
    { name: 'activeFilter', type: 'string', description: '当前选中的标签值，用于受控模式。' },
    { name: 'defaultActiveFilter', type: 'string', default: "'all'", description: '非受控时的初始标签值。' },
    { name: 'onFilterChange', type: '(value: string) => void', description: '点击标签时调用；按下“Reset Filters”时以 `\'all\'` 调用。' },
    { name: 'selectable', type: 'boolean', default: 'false', description: '增加一列复选框，表头带“选中本页全部”复选框。' },
    { name: 'selectedIds', type: 'string[]', description: '已选行的 id，用于受控模式。选择跨页保留，排序后也不会丢失。' },
    { name: 'defaultSelectedIds', type: 'string[]', description: '非受控时的初始选择。' },
    { name: 'onSelectionChange', type: '(ids: string[]) => void', description: '以新的已选 id 列表调用。' },
    { name: 'bulkActions', type: '(selectedIds: string[], clearSelection: () => void) => ReactNode', description: '在有行被选中时出现的选择栏里渲染按钮。' },
    { name: 'toolbarRight', type: 'ReactNode', description: '工具栏右端的内容，例如导出按钮。' },
    { name: 'density', type: "'comfortable' | 'compact'", default: "'comfortable'", description: '单元格内边距。' },
    { name: 'pageSize', type: 'number', default: '10', description: '每页行数。内置的 `Pagination` 渲染在表格下方。' },
    { name: 'page', type: 'number', description: '当前页（从 1 开始），用于受控模式。会被限制在有效页数内。' },
    { name: 'defaultPage', type: 'number', default: '1', description: '非受控时的初始页。' },
    { name: 'onPageChange', type: '(page: number) => void', description: '页码变化时调用，包括搜索或点击标签导致的重置为第 1 页。' },
    { name: 'onRowClick', type: '(row: T) => void', description: '让行可点击、可聚焦（`tabindex="0"`），在聚焦的行上按 Enter 也会调用它。点击复选框所在单元格不会触发。' },
    { name: 'emptyState', type: 'ReactNode', description: '替换内置的“No matching records”空状态，在没有任何行可显示时出现。' },
  ],
  EmptyState: [
    { name: 'title', type: 'string', required: true, description: '标题，渲染为 `<h4>`。' },
    { name: 'icon', type: 'ReactNode', description: '显示在标题上方的圆角方块里。仅作装饰，对辅助技术隐藏。' },
    { name: 'description', type: 'string', description: '标题下方的一两句说明。' },
    { name: 'action', type: 'ReactNode', description: '显示在说明下方的按钮。' },
  ],
  MetricCard: [
    { name: 'label', type: 'string', required: true, description: '度量的名称。' },
    { name: 'value', type: 'ReactNode', required: true, description: '数值，由你自行格式化。' },
    { name: 'delta', type: 'MetricCardDelta', description: '变化徽标 `{ value, direction, tone? }`。`tone` 默认：`up` 为 `success`，`down` 为 `danger`。' },
    { name: 'caption', type: 'ReactNode', description: '数值下方的小号等宽文字。' },
    { name: 'bars', type: 'number[]', description: '装饰性迷你柱状图的高度（0 到 100）。每根柱至少 14% 高，最后一根会高亮。' },
    { name: 'icon', type: 'ReactNode', description: '显示在标签之前。仅作装饰。' },
  ],
  Modal: [
    { name: 'open', type: 'boolean', required: true, description: '对话框是否显示。仅在打开时才挂载。' },
    { name: 'onClose', type: '() => void', required: true, description: '按 Escape、点按遮罩或点击关闭按钮时调用。是否真的关闭由你决定。' },
    { name: 'title', type: 'string', required: true, description: '标题，同时是对话框的无障碍名称。' },
    { name: 'description', type: 'string', description: '标题下方的一行说明，同时是对话框的无障碍描述。' },
    { name: 'footer', type: 'ReactNode', description: '靠右对齐的操作栏。不传则不渲染。' },
    { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '最大宽度：24rem、28rem 或 36rem。' },
    { name: 'children', type: 'ReactNode', required: true, description: '正文。' },
  ],
  Pagination: [
    { name: 'page', type: 'number', required: true, description: '当前页，从 1 开始。' },
    { name: 'pageCount', type: 'number', required: true, description: '总页数。每页渲染一个数字按钮。' },
    { name: 'onPageChange', type: '(page: number) => void', required: true, description: '以要跳转的页码调用。' },
    { name: 'totalItems', type: 'number', description: '总条数。只有同时给出它和 `pageSize`，才会显示“1–10 of 78”这样的范围。' },
    { name: 'pageSize', type: 'number', description: '每页条数，用于计算范围。' },
  ],
  Select: [
    { name: 'options', type: 'SelectOption[]', required: true, description: '选项，每项为 `{ value, label, meta?, disabled? }`。`disabled` 的选项仍显示但不可选。' },
    { name: 'label', type: 'string', description: '可见标签，与按钮关联，也作为列表框的名称。' },
    { name: 'value', type: 'string', description: '当前选中的选项值，用于受控模式。' },
    { name: 'defaultValue', type: 'string', description: '非受控时的初始值。默认为空，此时显示占位文字。' },
    { name: 'onChange', type: '(value: string) => void', description: '以所选选项的值调用。' },
    { name: 'placeholder', type: 'string', default: "'Select an option…'", description: '没有选项与 `value` 匹配时显示。没有 `label` 时，它也作为列表框的名称。' },
    { name: 'disabled', type: 'boolean', default: 'false', description: '禁用按钮，菜单无法打开。' },
  ],
  SlideOverDrawer: [
    { name: 'open', type: 'boolean', required: true, description: '抽屉是否显示。仅在打开时才挂载。' },
    { name: 'onClose', type: '() => void', required: true, description: '按 Escape、点按遮罩或点击关闭按钮时调用。是否真的关闭由你决定。' },
    { name: 'title', type: 'string', required: true, description: '标题，同时是面板的无障碍名称。' },
    { name: 'subtitle', type: 'string', description: '标题下方的一行等宽文字，同时是面板的无障碍描述。' },
    { name: 'headerBadge', type: 'ReactNode', description: '显示在标题旁，例如状态 `Badge`。' },
    { name: 'footer', type: 'ReactNode', description: '操作栏，其子元素分布在两端。不传则不渲染。' },
    { name: 'width', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '最大宽度：24rem、28rem 或 36rem。' },
    { name: 'side', type: "'left' | 'right'", default: "'right'", description: '面板贴住窗口的哪一侧，遮罩也朝同一侧对齐。' },
    { name: 'hideHeader', type: 'boolean', default: 'false', description: '隐藏标题行、其关闭按钮以及正文内边距。`title` 仍是无障碍名称，宿主自行提供界面结构。' },
    { name: 'backdropClassName', type: 'string', description: '追加到 portal 遮罩上的类名，与默认样式合并。' },
    { name: 'children', type: 'ReactNode', required: true, description: '正文，比面板高时可滚动。' },
  ],
  UsageQuotaBar: [
    { name: 'label', type: 'string', required: true, description: '被计量的对象，同时是进度条的无障碍名称。' },
    { name: 'used', type: 'number', required: true, description: '已用量。' },
    { name: 'limit', type: 'number', required: true, description: '额度。额度小于等于 0 时进度条为空，显示 0%。' },
    { name: 'unit', type: 'string', description: '附在额度之后，例如 `GB`。' },
    { name: 'formatValue', type: '(n: number) => string', default: 'formatCompact', description: '格式化 `used` 和 `limit`。默认是英文紧凑记法（`1.2M`）。' },
    { name: 'meta', type: 'ReactNode', description: '进度条下方的一行，右端显示百分比。不传则不渲染。' },
  ],
}
