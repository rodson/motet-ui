'use client'

/**
 * Live examples for the console component pages. One client module: nearly
 * every example holds state, which an MDX page (a server component) cannot
 * pass in.
 *
 * Prose and sample data follow the page locale. The library's own fixed
 * strings ("Next page", "Select all rows on this page", "Close dialog", …) stay
 * English; code, prop values and ids stay English. There are no timers here.
 * `Modal` and `SlideOverDrawer` are portalled: they cover the viewport while
 * open, as they do in an app, and take the theme of the preview they are in.
 */

import { Database, Gauge, Key, Zap } from 'lucide-react'
import {
  AlertBanner,
  Badge,
  Breadcrumbs,
  Button,
  DataTable,
  EmptyState,
  Input,
  MetricCard,
  Modal,
  Pagination,
  Playground,
  RequestLog,
  Select,
  SlideOverDrawer,
  TraceTimeline,
  Typography,
  UsageQuotaBar,
  type BreadcrumbItem,
  type DataTableColumn,
  type DataTableFilterPill,
  type PlaygroundLabels,
  type PlaygroundStatus,
  type RequestLogEntry,
  type RequestLogFilter,
  type RequestLogLabels,
  type SelectOption,
  type TraceSpan,
  type TraceTimelineLabels,
  type TraceTimelineView,
} from 'motet-ui'
import { useMemo, useState } from 'react'
import { useDocsLang, type DocsLang } from '@/components/docs/strings'

/** Picks the string for the page locale. */
function useText<T>(text: Record<DocsLang, T>): T {
  return text[useDocsLang()]
}

const stack = 'flex w-full max-w-3xl flex-col gap-4'

/* ------------------------------------------------------------------------ */
/* Sample data shared by the table examples                                  */
/* ------------------------------------------------------------------------ */

type RequestStatus = 'ok' | 'error' | 'pending'

interface RequestRow {
  id: string
  model: string
  status: RequestStatus
  latency: number
  tokens: number
}

const REQUESTS: RequestRow[] = [
  { id: 'req_01', model: 'atlas-s', status: 'ok', latency: 212, tokens: 1840 },
  { id: 'req_02', model: 'atlas-l', status: 'ok', latency: 1480, tokens: 9200 },
  { id: 'req_03', model: 'atlas-m', status: 'error', latency: 340, tokens: 410 },
  { id: 'req_04', model: 'atlas-s', status: 'ok', latency: 190, tokens: 1260 },
  { id: 'req_05', model: 'atlas-l', status: 'pending', latency: 2210, tokens: 0 },
  { id: 'req_06', model: 'atlas-m', status: 'ok', latency: 560, tokens: 3120 },
  { id: 'req_07', model: 'atlas-s', status: 'ok', latency: 230, tokens: 1510 },
  { id: 'req_08', model: 'atlas-l', status: 'error', latency: 1720, tokens: 7800 },
  { id: 'req_09', model: 'atlas-m', status: 'ok', latency: 610, tokens: 2890 },
  { id: 'req_10', model: 'atlas-s', status: 'ok', latency: 205, tokens: 1330 },
  { id: 'req_11', model: 'atlas-m', status: 'error', latency: 295, tokens: 380 },
  { id: 'req_12', model: 'atlas-l', status: 'ok', latency: 1390, tokens: 8640 },
  { id: 'req_13', model: 'atlas-s', status: 'ok', latency: 244, tokens: 1710 },
  { id: 'req_14', model: 'atlas-m', status: 'pending', latency: 780, tokens: 0 },
]

const STATUS_VARIANT = { ok: 'success', error: 'danger', pending: 'warning' } as const

const TABLE_TEXT = {
  en: {
    request: 'Request',
    model: 'Model',
    status: 'Status',
    latency: 'Latency',
    tokens: 'Tokens',
    statuses: { ok: 'Succeeded', error: 'Failed', pending: 'Pending' },
    all: 'All',
    search: 'Search requests…',
    retry: 'Retry selected',
    idle: 'Select rows to retry them.',
    retried: (n: number) => `Retried ${n} ${n === 1 ? 'request' : 'requests'}.`,
  },
  zh: {
    request: '请求',
    model: '模型',
    status: '状态',
    latency: '延迟',
    tokens: '令牌数',
    statuses: { ok: '成功', error: '失败', pending: '进行中' },
    all: '全部',
    search: '搜索请求…',
    retry: '重试所选',
    idle: '选中若干行即可重试。',
    retried: (n: number) => `已重试 ${n} 个请求。`,
  },
}

function useRequestColumns(): DataTableColumn<RequestRow>[] {
  const t = useText(TABLE_TEXT)
  return useMemo(
    () => [
      { key: 'id', header: t.request, render: (r) => <span className="font-mono text-xs">{r.id}</span> },
      { key: 'model', header: t.model, sortable: true, sortValue: (r) => r.model, render: (r) => r.model },
      {
        key: 'status',
        header: t.status,
        render: (r) => (
          <Badge variant={STATUS_VARIANT[r.status]} dot>
            {t.statuses[r.status]}
          </Badge>
        ),
      },
      {
        key: 'latency',
        header: t.latency,
        align: 'right',
        sortable: true,
        sortValue: (r) => r.latency,
        render: (r) => <span className="font-mono text-xs">{r.latency} ms</span>,
      },
      {
        key: 'tokens',
        header: t.tokens,
        align: 'right',
        sortable: true,
        sortValue: (r) => r.tokens,
        render: (r) => <span className="font-mono text-xs">{r.tokens.toLocaleString('en')}</span>,
      },
    ],
    [t],
  )
}

/* ------------------------------------------------------------------------ */
/* DataTable                                                                 */
/* ------------------------------------------------------------------------ */

export function DataTableDemo() {
  const t = useText(TABLE_TEXT)
  const columns = useRequestColumns()
  const [filter, setFilter] = useState('all')
  const [note, setNote] = useState<number | null>(null)

  const pills: DataTableFilterPill[] = [
    { value: 'all', label: t.all, count: REQUESTS.length },
    ...(['ok', 'error', 'pending'] as const).map((s) => ({
      value: s,
      label: t.statuses[s],
      count: REQUESTS.filter((r) => r.status === s).length,
    })),
  ]
  const rows = filter === 'all' ? REQUESTS : REQUESTS.filter((r) => r.status === filter)

  return (
    <div className={stack}>
      <DataTable
        rows={rows}
        columns={columns}
        pageSize={5}
        searchPlaceholder={t.search}
        searchFilter={(row, q) => row.id.includes(q) || row.model.includes(q)}
        filters={pills}
        activeFilter={filter}
        onFilterChange={setFilter}
        selectable
        bulkActions={(ids, clear) => (
          <Button
            size="xs"
            variant="outline"
            pill
            onClick={() => {
              setNote(ids.length)
              clear()
            }}
          >
            {t.retry}
          </Button>
        )}
      />
      <Typography variant="caption" data-testid="table-note">
        {note === null ? t.idle : t.retried(note)}
      </Typography>
    </div>
  )
}

export function DataTableRowClick() {
  const t = useText({
    en: { none: 'Click a row, or focus it and press Enter.', opened: 'Opened' },
    zh: { none: '点击一行，或聚焦后按 Enter。', opened: '已打开' },
  })
  const columns = useRequestColumns()
  const [opened, setOpened] = useState<string | null>(null)
  return (
    <div className={stack}>
      <DataTable
        rows={REQUESTS.slice(0, 5)}
        columns={columns}
        density="compact"
        pageSize={5}
        onRowClick={(row) => setOpened(row.id)}
      />
      <Typography variant="caption">
        <span data-testid="opened">{opened ? `${t.opened} ${opened}` : t.none}</span>
      </Typography>
    </div>
  )
}

export function DataTableEmpty() {
  const t = useText({
    en: { title: 'Nothing logged yet', description: 'Requests appear here as soon as your app makes one.' },
    zh: { title: '暂无记录', description: '应用发出第一个请求后，它就会出现在这里。' },
  })
  const columns = useRequestColumns()
  return (
    <div className={stack}>
      <DataTable
        rows={[]}
        columns={columns}
        emptyState={
          <EmptyState icon={<Database className="h-5 w-5" />} title={t.title} description={t.description} />
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Select                                                                    */
/* ------------------------------------------------------------------------ */

const REGIONS: SelectOption[] = [
  { value: 'us-east', label: 'Virginia', meta: 'us-east-1' },
  { value: 'us-west', label: 'Oregon', meta: 'us-west-2' },
  { value: 'eu-central', label: 'Frankfurt', meta: 'eu-central-1' },
  { value: 'ap-south', label: 'Mumbai', meta: 'ap-south-1' },
]

export function SelectDemo() {
  const t = useText({
    en: { region: 'Region', placeholder: 'Choose a region…', selected: 'Selected value:', plan: 'Plan', free: 'Free' },
    zh: { region: '区域', placeholder: '选择区域…', selected: '当前值：', plan: '套餐', free: '免费版' },
  })
  const [region, setRegion] = useState('us-east')
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <Select label={t.region} placeholder={t.placeholder} options={REGIONS} value={region} onChange={setRegion} />
      <Typography variant="caption">
        {t.selected} <span data-testid="select-value">{region}</span>
      </Typography>
      <Select label={t.plan} disabled options={[{ value: 'free', label: t.free }]} defaultValue="free" />
    </div>
  )
}

export function SelectFiltered() {
  const t = useText({
    en: { filter: 'Filter regions', region: 'Region', placeholder: 'Choose a region…', hint: 'Select has no search box of its own; narrow `options` yourself.' },
    zh: { filter: '筛选区域', region: '区域', placeholder: '选择区域…', hint: 'Select 自带没有搜索框，请自行收窄 `options`。' },
  })
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('')
  const q = query.trim().toLowerCase()
  const options = REGIONS.filter((o) => !q || o.label.toLowerCase().includes(q) || o.meta?.includes(q))
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <Input label={t.filter} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="fra…" />
      <Select label={t.region} placeholder={t.placeholder} options={options} value={region} onChange={setRegion} />
      <Typography variant="caption">{t.hint.replaceAll('`', '')}</Typography>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Modal                                                                     */
/* ------------------------------------------------------------------------ */

export function ModalDemo() {
  const t = useText({
    en: {
      open: 'Create key',
      title: 'Create API key',
      description: 'The secret is shown once, right after you create it.',
      name: 'Name',
      cancel: 'Cancel',
      create: 'Create',
      none: 'Nothing created yet.',
      cancelled: 'Nothing created: cancelled.',
      created: (n: string) => `Created ${n}.`,
    },
    zh: {
      open: '创建密钥',
      title: '创建 API 密钥',
      description: '密钥只会在创建后显示一次。',
      name: '名称',
      cancel: '取消',
      create: '创建',
      none: '尚未创建。',
      cancelled: '已取消，未创建。',
      created: (n: string) => `已创建 ${n}。`,
    },
  })
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const close = () => setOpen(false)
  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={() => setOpen(true)}>{t.open}</Button>
      <Typography variant="caption" data-testid="modal-note">
        {note ?? t.none}
      </Typography>
      <Modal
        open={open}
        onClose={() => {
          setNote(t.cancelled)
          close()
        }}
        title={t.title}
        description={t.description}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setNote(t.cancelled)
                close()
              }}
            >
              {t.cancel}
            </Button>
            <Button
              disabled={!name.trim()}
              onClick={() => {
                setNote(t.created(name.trim()))
                setName('')
                close()
              }}
            >
              {t.create}
            </Button>
          </>
        }
      >
        <Input label={t.name} value={name} onChange={(e) => setName(e.target.value)} placeholder="prod-server" />
      </Modal>
    </div>
  )
}

export function ModalConfirmDemo() {
  const t = useText({
    en: {
      open: 'Delete key',
      title: 'Delete this key?',
      description: 'Requests that use it will start failing immediately.',
      cancel: 'Keep it',
      confirm: 'Delete permanently',
      none: 'prod-server is active.',
      done: 'Deleted prod-server.',
    },
    zh: {
      open: '删除密钥',
      title: '删除这个密钥？',
      description: '使用它的请求会立即开始失败。',
      cancel: '保留',
      confirm: '永久删除',
      none: 'prod-server 处于启用状态。',
      done: '已删除 prod-server。',
    },
  })
  const [open, setOpen] = useState(false)
  const [deleted, setDeleted] = useState(false)
  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="danger" onClick={() => setOpen(true)} disabled={deleted}>
        {t.open}
      </Button>
      <Typography variant="caption" data-testid="confirm-note">
        {deleted ? t.done : t.none}
      </Typography>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title={t.title}
        description={t.description}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDeleted(true)
                setOpen(false)
              }}
            >
              {t.confirm}
            </Button>
          </>
        }
      >
        <Typography variant="caption">prod-server · sk-live-…4f2a</Typography>
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* SlideOverDrawer                                                           */
/* ------------------------------------------------------------------------ */

export function SlideOverDrawerDemo() {
  const t = useText({
    en: {
      open: 'Open request',
      failed: 'Failed',
      fields: [
        ['Status', '429 Too Many Requests'],
        ['Model', 'atlas-m'],
        ['Latency', '340 ms'],
        ['Tokens', '410'],
        ['Key', 'prod-server'],
      ],
      hint: 'Retrying re-sends the request with the same body.',
      retry: 'Retry',
      none: 'No action yet.',
      queued: 'Retry queued for req_03.',
    },
    zh: {
      open: '打开请求',
      failed: '失败',
      fields: [
        ['状态', '429 Too Many Requests'],
        ['模型', 'atlas-m'],
        ['延迟', '340 ms'],
        ['令牌数', '410'],
        ['密钥', 'prod-server'],
      ],
      hint: '重试会用相同的请求体重新发送。',
      retry: '重试',
      none: '尚无操作。',
      queued: '已为 req_03 加入重试队列。',
    },
  })
  const [open, setOpen] = useState(false)
  const [queued, setQueued] = useState(false)
  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="outline" onClick={() => setOpen(true)}>
        {t.open}
      </Button>
      <Typography variant="caption" data-testid="drawer-note">
        {queued ? t.queued : t.none}
      </Typography>
      <SlideOverDrawer
        open={open}
        onClose={() => setOpen(false)}
        title="req_03"
        subtitle="atlas-m · 340 ms"
        headerBadge={<Badge variant="danger">{t.failed}</Badge>}
        footer={
          <>
            <span className="text-xs text-[var(--mt-text-tertiary)]">{t.hint}</span>
            <Button
              size="sm"
              onClick={() => {
                setQueued(true)
                setOpen(false)
              }}
            >
              {t.retry}
            </Button>
          </>
        }
      >
        <dl className="flex flex-col gap-3 text-sm">
          {t.fields.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-[var(--mt-border-subtle)] pb-3 last:border-0">
              <dt className="text-[var(--mt-text-tertiary)]">{k}</dt>
              <dd className="font-mono text-xs text-[var(--mt-text-primary)]">{v}</dd>
            </div>
          ))}
        </dl>
      </SlideOverDrawer>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Pagination                                                                */
/* ------------------------------------------------------------------------ */

export function PaginationDemo() {
  const t = useText({
    en: { page: 'Current page:', plain: 'Without totals, only the buttons render.' },
    zh: { page: '当前页：', plain: '不传总数时，只渲染按钮。' },
  })
  const [page, setPage] = useState(1)
  const [plainPage, setPlainPage] = useState(3)
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Pagination page={page} pageCount={8} totalItems={78} pageSize={10} onPageChange={setPage} />
        <Typography variant="caption">
          {t.page} <span data-testid="page">{page}</span>
        </Typography>
      </div>
      <div className="flex flex-col gap-2">
        <Pagination page={plainPage} pageCount={5} onPageChange={setPlainPage} />
        <Typography variant="caption">{t.plain}</Typography>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* AlertBanner                                                               */
/* ------------------------------------------------------------------------ */

export function AlertBannerDemo() {
  const t = useText({
    en: {
      title: 'Usage is at 92% of your monthly quota',
      description: 'Requests are rejected once you reach 100%. Upgrade to raise the limit.',
      action: 'Upgrade plan',
      again: 'Show banner again',
      none: 'No action yet.',
      upgrade: 'Upgrade clicked.',
    },
    zh: {
      title: '本月额度已用 92%',
      description: '达到 100% 后请求会被拒绝。升级套餐可提高上限。',
      action: '升级套餐',
      again: '再次显示横幅',
      none: '尚无操作。',
      upgrade: '已点击“升级”。',
    },
  })
  const [visible, setVisible] = useState(true)
  const [note, setNote] = useState<string | null>(null)
  return (
    <div className={stack}>
      {visible ? (
        <AlertBanner
          tone="warning"
          title={t.title}
          description={t.description}
          dismissible
          onDismiss={() => setVisible(false)}
          action={
            <Button size="xs" variant="outline" pill onClick={() => setNote(t.upgrade)}>
              {t.action}
            </Button>
          }
        />
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setVisible(true)}>
          {t.again}
        </Button>
      )}
      <Typography variant="caption" data-testid="banner-note">
        {note ?? t.none}
      </Typography>
    </div>
  )
}

export function AlertBannerTones() {
  const t = useText({
    en: {
      info: ['A new model is available', 'Atlas-L is now in beta for all projects.'],
      success: ['Key rotated', 'The old key keeps working for 24 hours.'],
      warning: ['Approaching the rate limit', 'You used 90% of your requests per minute.'],
      danger: ['Billing failed', 'Update your payment method to avoid a suspension.'],
    },
    zh: {
      info: ['有新模型可用', 'Atlas-L 现已对所有项目开放测试。'],
      success: ['密钥已轮换', '旧密钥在 24 小时内仍可使用。'],
      warning: ['接近速率上限', '你已用掉每分钟请求数的 90%。'],
      danger: ['扣费失败', '请更新支付方式，以免服务被暂停。'],
    },
  })
  return (
    <div className={stack}>
      {(['info', 'success', 'warning', 'danger'] as const).map((tone) => (
        <AlertBanner key={tone} tone={tone} title={t[tone][0]} description={t[tone][1]} />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* MetricCard                                                                */
/* ------------------------------------------------------------------------ */

export function MetricCardDemo() {
  const t = useText({
    en: {
      d7: '7 days',
      d30: '30 days',
      range: 'Range',
      requests: 'Requests',
      errors: 'Error rate',
      latency: 'p95 latency',
      vs: 'vs previous period',
    },
    zh: {
      d7: '7 天',
      d30: '30 天',
      range: '时间范围',
      requests: '请求数',
      errors: '错误率',
      latency: 'p95 延迟',
      vs: '较上一周期',
    },
  })
  const [range, setRange] = useState<'7d' | '30d'>('7d')
  const data = {
    '7d': { requests: '1.28M', delta: '12.4%', errors: '0.42%', errorDelta: '0.08 pt', latency: '640 ms', bars: [40, 55, 48, 62, 58, 71, 80] },
    '30d': { requests: '5.41M', delta: '8.1%', errors: '0.51%', errorDelta: '0.03 pt', latency: '655 ms', bars: [50, 52, 60, 58, 66, 70, 74] },
  }[range]
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <div role="group" aria-label={t.range} className="flex gap-2">
        {(['7d', '30d'] as const).map((r) => (
          <Button
            key={r}
            size="xs"
            pill
            variant={range === r ? 'primary' : 'outline'}
            aria-pressed={range === r}
            onClick={() => setRange(r)}
          >
            {r === '7d' ? t.d7 : t.d30}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          label={t.requests}
          icon={<Zap className="h-3.5 w-3.5" />}
          value={data.requests}
          delta={{ value: data.delta, direction: 'up' }}
          caption={t.vs}
          bars={data.bars}
        />
        <MetricCard
          label={t.errors}
          icon={<Gauge className="h-3.5 w-3.5" />}
          value={data.errors}
          delta={{ value: data.errorDelta, direction: 'down', tone: 'success' }}
          caption={t.vs}
        />
        <MetricCard label={t.latency} value={data.latency} caption="atlas-m" bars={[70, 60, 66, 52, 58, 49, 45]} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* UsageQuotaBar                                                             */
/* ------------------------------------------------------------------------ */

const REQUEST_LIMIT = 1_000_000

export function UsageQuotaBarDemo() {
  const t = useText({
    en: { requests: 'Requests', tokens: 'Tokens', seats: 'Seats', storage: 'Storage', renews: 'Renews on the 1st', reset: 'Reset', unit: 'GB' },
    zh: { requests: 'Requests', tokens: 'Tokens', seats: 'Seats', storage: 'Storage', renews: '每月 1 日续期', reset: '重置', unit: 'GB' },
  })
  const [used, setUsed] = useState(400_000)
  const add = (pct: number) => setUsed((u) => u + (REQUEST_LIMIT * pct) / 100)
  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <UsageQuotaBar label={t.requests} used={used} limit={REQUEST_LIMIT} meta={t.renews} />
      <div className="flex gap-2">
        <Button size="xs" variant="outline" pill onClick={() => add(40)}>
          Use 40%
        </Button>
        <Button size="xs" variant="outline" pill onClick={() => add(15)}>
          Use 15%
        </Button>
        <Button size="xs" variant="ghost" pill onClick={() => setUsed(400_000)}>
          {t.reset}
        </Button>
      </div>
      <UsageQuotaBar label={t.tokens} used={62_000_000} limit={100_000_000} />
      <UsageQuotaBar label={t.seats} used={8} limit={10} formatValue={(n) => String(n)} />
      <UsageQuotaBar label={t.storage} used={96} limit={100} unit={t.unit} formatValue={(n) => String(n)} />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Breadcrumbs                                                               */
/* ------------------------------------------------------------------------ */

export function BreadcrumbsDemo() {
  const t = useText({
    en: { reset: 'Reset trail', at: 'Current page id:' },
    zh: { reset: '重置路径', at: '当前页面 id：' },
  })
  const labels = useText({
    en: ['Home', 'API keys', 'prod-server', 'Rotate key'],
    zh: ['首页', 'API keys', 'prod-server', '轮换密钥'],
  })
  const full: BreadcrumbItem[] = ['home', 'api-keys', 'key-4f2a', 'rotate'].map((id, i) => ({ id, label: labels[i] }))
  const [depth, setDepth] = useState(full.length)
  const items = full.slice(0, depth)
  return (
    <div className="flex flex-col items-center gap-3">
      <Breadcrumbs items={items} onNavigate={(id) => setDepth(full.findIndex((i) => i.id === id) + 1)} />
      <Typography variant="caption">
        {t.at} <span data-testid="crumb">{items[items.length - 1].id}</span>
      </Typography>
      <Button size="xs" variant="ghost" onClick={() => setDepth(full.length)}>
        {t.reset}
      </Button>
    </div>
  )
}

export function BreadcrumbsLinks() {
  const t = useText({
    en: ['Home', 'Docs', 'Breadcrumbs'],
    zh: ['首页', '文档', 'Breadcrumbs'],
  })
  return (
    <Breadcrumbs
      items={[
        { id: 'home', label: t[0], href: '#preview' },
        { id: 'docs', label: t[1], href: 'https://rodson.github.io/motet-ui/' },
        { id: 'breadcrumbs', label: t[2] },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* EmptyState                                                                */
/* ------------------------------------------------------------------------ */

export function EmptyStateDemo() {
  const t = useText({
    en: {
      title: 'No API keys yet',
      description: 'Create a key to call the API from your own code.',
      action: 'Create key',
      remove: 'Delete',
      created: 'Created just now',
    },
    zh: {
      title: '还没有 API 密钥',
      description: '创建一个密钥，就能在自己的代码里调用 API。',
      action: '创建密钥',
      remove: '删除',
      created: '刚刚创建',
    },
  })
  const [has, setHas] = useState(false)
  return (
    <div className={stack}>
      {has ? (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-4 py-3">
          <div className="flex flex-col">
            <span className="font-mono text-sm text-[var(--mt-text-primary)]">prod-server</span>
            <span className="text-xs text-[var(--mt-text-tertiary)]">{t.created}</span>
          </div>
          <Button size="xs" variant="danger" onClick={() => setHas(false)}>
            {t.remove}
          </Button>
        </div>
      ) : (
        <EmptyState
          icon={<Key className="h-5 w-5" />}
          title={t.title}
          description={t.description}
          action={<Button onClick={() => setHas(true)}>{t.action}</Button>}
        />
      )}
    </div>
  )
}

export function EmptyStateVariants() {
  const t = useText({
    en: { a: 'No results', aDesc: 'Try a different search.', b: 'You are all caught up' },
    zh: { a: '没有结果', aDesc: '换个搜索词试试。', b: '已全部处理完' },
  })
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <EmptyState title={t.a} description={t.aDesc} className="py-8" />
      <EmptyState title={t.b} className="py-8" />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Console visualization: local constants, one row of controls above content  */
/* ------------------------------------------------------------------------ */

/** Only prose detail follows the locale; technical identifiers stay shared. */
type LocaleLogEntry = Omit<RequestLogEntry, 'detail'> & {
  detail?: string | Record<DocsLang, string>
}

const LOG_ENTRIES: LocaleLogEntry[] = [
  { id: 'req-1', timestamp: '12:04:31', method: 'POST', path: '/v1/chat', status: 'success', latencyMs: 842, tokens: 612, detail: 'model=atlas-m\nstatus=200' },
  { id: 'req-2', timestamp: '12:04:33', method: 'POST', path: '/v1/chat', status: 'warning', latencyMs: 1480, tokens: 9200, detail: { en: 'Approaching the rate limit', zh: '接近速率限制' } },
  { id: 'req-3', timestamp: '12:04:35', method: 'POST', path: '/v1/chat', status: 'error', latencyMs: 340, tokens: 410, detail: '429 Too Many Requests' },
  { id: 'req-4', timestamp: '12:04:36', method: 'POST', path: '/v1/chat', status: 'running', latencyMs: 0 },
  { id: 'req-5', timestamp: '12:04:38', method: 'GET', path: '/v1/usage', status: 'success', latencyMs: 226, tokens: 510 },
]

const LOG_LABELS: Record<DocsLang, RequestLogLabels> = {
  en: {
    filterAll: 'All', filterSuccess: 'Success', filterWarning: 'Warning', filterError: 'Error', filterRunning: 'Running',
    statusSuccess: 'Success', statusWarning: 'Warning', statusError: 'Error', statusRunning: 'Running',
    columnTime: 'Time', columnMethod: 'Method', columnPath: 'Path', columnStatus: 'Status', columnLatency: 'Latency', columnTokens: 'Tokens',
    filterLabel: 'Filter by status', detailLabel: 'Detail', truncated: 'requests shown',
  },
  zh: {
    filterAll: '全部', filterSuccess: '成功', filterWarning: '警告', filterError: '失败', filterRunning: '进行中',
    statusSuccess: '成功', statusWarning: '警告', statusError: '失败', statusRunning: '进行中',
    columnTime: '时间', columnMethod: '方法', columnPath: '路径', columnStatus: '状态', columnLatency: '延迟', columnTokens: '令牌数',
    filterLabel: '按状态筛选', detailLabel: '详情', truncated: '条请求已显示',
  },
}

const LOG_TEXT = {
  en: { empty: 'No requests match this filter.', idle: 'Select a row to see its detail.', selected: 'Selected:' },
  zh: { empty: '没有符合筛选条件的请求。', idle: '选中一行可查看详情。', selected: '已选：' },
}

/** The filter row is inside `RequestLog`, as one full row above its table. */
export function RequestLogDemo() {
  const lang = useDocsLang()
  const copy = LOG_TEXT[lang]
  const [filter, setFilter] = useState<RequestLogFilter>('all')
  const [selectedId, setSelectedId] = useState('')
  const entries = useMemo<RequestLogEntry[]>(
    () => LOG_ENTRIES.map(({ detail, ...entry }) => ({
      ...entry,
      detail: typeof detail === 'string' ? detail : detail?.[lang],
    })),
    [lang],
  )
  return (
    <div className={stack}>
      <RequestLog
        entries={entries}
        labels={LOG_LABELS[lang]}
        statusFilter={filter}
        onStatusFilterChange={(next) => { setFilter(next); setSelectedId('') }}
        selectedId={selectedId}
        onSelect={setSelectedId}
        emptyLabel={copy.empty}
      />
      <Typography variant="caption" data-testid="request-log-note">
        {selectedId ? `${copy.selected} ${selectedId}` : copy.idle}
      </Typography>
    </div>
  )
}

const TRACE_SPANS: Record<DocsLang, TraceSpan[]> = {
  en: [
    { id: 'retrieve', label: 'Retrieve', startMs: 0, durationMs: 120, status: 'done', meta: 'docs' },
    { id: 'model', label: 'Model', startMs: 120, durationMs: 420, status: 'running', meta: 'gpt-4o' },
    { id: 'tool', label: 'Tool call', startMs: 260, durationMs: 180, status: 'error', meta: 'timeout' },
    { id: 'render', label: 'Render', startMs: 860, durationMs: 90, status: 'done' },
  ],
  zh: [
    { id: 'retrieve', label: '检索', startMs: 0, durationMs: 120, status: 'done', meta: 'docs' },
    { id: 'model', label: '模型', startMs: 120, durationMs: 420, status: 'running', meta: 'gpt-4o' },
    { id: 'tool', label: '工具调用', startMs: 260, durationMs: 180, status: 'error', meta: 'timeout' },
    { id: 'render', label: '渲染', startMs: 860, durationMs: 90, status: 'done' },
  ],
}

const TRACE_LABELS: Record<DocsLang, TraceTimelineLabels> = {
  en: {
    chart: 'Chart', table: 'Table', viewLabel: 'View', statusLabel: 'Status',
    statusDone: 'Done', statusError: 'Error', statusRunning: 'Running',
    columnLabel: 'Span', columnStart: 'Start', columnDuration: 'Duration', columnStatus: 'Status', columnMeta: 'Meta',
    truncated: 'spans shown',
  },
  zh: {
    chart: '图表', table: '表格', viewLabel: '视图', statusLabel: '状态',
    statusDone: '已完成', statusError: '失败', statusRunning: '进行中',
    columnLabel: '分段', columnStart: '起点', columnDuration: '时长', columnStatus: '状态', columnMeta: '备注',
    truncated: '个分段已显示',
  },
}

const TRACE_TEXT = {
  en: {
    hint: 'Hover or focus a bar for its numbers; Table lists every span.',
    empty: 'No spans', view: 'View:', chart: 'Chart', table: 'Table', selected: 'Selected:', none: 'none',
  },
  zh: {
    hint: '悬停或聚焦条形查看数值；表格列出全部分段。',
    empty: '没有分段', view: '视图：', chart: '图表', table: '表格', selected: '已选：', none: '无',
  },
}

/** The chart's view toggle is one row above the marks; hover/focus and the table twin are live. */
export function TraceTimelineDemo() {
  const lang = useDocsLang()
  const copy = TRACE_TEXT[lang]
  const [view, setView] = useState<TraceTimelineView>('chart')
  const [selectedId, setSelectedId] = useState('')
  return (
    <div className={stack}>
      <TraceTimeline
        spans={TRACE_SPANS[lang]}
        labels={TRACE_LABELS[lang]}
        durationMs={1000}
        view={view}
        onViewChange={setView}
        selectedId={selectedId}
        onSelectSpan={setSelectedId}
        emptyLabel={copy.empty}
      />
      <Typography variant="caption" data-testid="trace-timeline-hint">
        {copy.hint}
      </Typography>
      <Typography variant="caption" data-testid="trace-timeline-note">
        {`${copy.view} ${copy[view]} · ${copy.selected} ${selectedId || copy.none}`}
      </Typography>
    </div>
  )
}

const PLAYGROUND_ORDER: PlaygroundStatus[] = ['idle', 'running', 'done', 'error']
const PLAYGROUND_STATUS_KEY: Record<PlaygroundStatus, 'statusIdle' | 'statusRunning' | 'statusDone' | 'statusError'> = {
  idle: 'statusIdle', running: 'statusRunning', done: 'statusDone', error: 'statusError',
}

const PLAYGROUND_LABELS: Record<DocsLang, PlaygroundLabels> = {
  en: {
    run: 'Run', reset: 'Reset', statusLabel: 'Status',
    statusIdle: 'Idle', statusRunning: 'Running', statusDone: 'Done', statusError: 'Error',
    outputLabel: 'Output', emptyOutput: 'No output yet',
  },
  zh: {
    run: '运行', reset: '重置', statusLabel: '状态',
    statusIdle: '空闲', statusRunning: '运行中', statusDone: '已完成', statusError: '失败',
    outputLabel: '输出', emptyOutput: '暂无输出',
  },
}

const PLAYGROUND_TEXT = {
  en: {
    title: 'Prompt playground',
    description: 'A local example: the host owns the controls, output and status.',
    statusGroup: 'Status', controlsLabel: 'Model', controlsValue: 'atlas-m · temperature 0',
    output: '200 OK · 842 ms · 612 tokens',
    idle: 'No action yet.', ran: 'Run clicked.', reset: 'Reset clicked.',
  },
  zh: {
    title: '提示词试验台',
    description: '本地示例：控件、输出与状态都由宿主掌管。',
    statusGroup: '状态', controlsLabel: '模型', controlsValue: 'atlas-m · temperature 0',
    output: '200 OK · 842 ms · 612 tokens',
    idle: '尚无操作。', ran: '已点击运行。', reset: '已点击重置。',
  },
}

/** One status row above the shell; the slots are host-owned constants, not work done by the shell. */
export function PlaygroundDemo() {
  const lang = useDocsLang()
  const copy = PLAYGROUND_TEXT[lang]
  const labels = PLAYGROUND_LABELS[lang]
  const [status, setStatus] = useState<PlaygroundStatus>('idle')
  const [note, setNote] = useState<'idle' | 'ran' | 'reset'>('idle')
  return (
    <div className={stack}>
      <div role="group" aria-label={copy.statusGroup} className="motet-toolbar-row flex w-full flex-wrap items-center gap-2">
        {PLAYGROUND_ORDER.map((value) => (
          <Button
            key={value}
            size="xs"
            pill
            variant={status === value ? 'primary' : 'outline'}
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
          >
            {labels[PLAYGROUND_STATUS_KEY[value]]}
          </Button>
        ))}
      </div>
      <Playground
        title={copy.title}
        description={copy.description}
        status={status}
        labels={labels}
        controls={
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-[var(--mt-text-tertiary)]">{copy.controlsLabel}</span>
            <span data-testid="playground-controls" className="font-mono text-xs text-[var(--mt-text-primary)]">
              {copy.controlsValue}
            </span>
          </div>
        }
        output={
          <span data-testid="playground-output" className="font-mono text-xs text-[var(--mt-text-primary)]">
            {copy.output}
          </span>
        }
        onRun={() => {
          setStatus('running')
          setNote('ran')
        }}
        onReset={() => {
          setStatus('idle')
          setNote('reset')
        }}
      />
      <Typography variant="caption" data-testid="playground-note">
        {copy[note]}
      </Typography>
    </div>
  )
}
