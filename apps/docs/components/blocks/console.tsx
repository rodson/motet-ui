'use client'

import { Activity, Gauge, Zap } from 'lucide-react'
import {
  AlertBanner,
  Badge,
  Breadcrumbs,
  Button,
  DataTable,
  MetricCard,
  Select,
  SurfaceCard,
  UsageQuotaBar,
  type DataTableColumn,
} from 'motet-ui'
import { useMemo, useState } from 'react'

type Status = 'ok' | 'error' | 'pending'
interface Request {
  id: string
  key: string
  model: string
  status: Status
  latency: number
  tokens: number
}

const MODELS = ['atlas-s', 'atlas-m', 'atlas-l']
const STATUSES: Status[] = ['ok', 'ok', 'ok', 'error', 'ok', 'pending', 'ok', 'ok', 'error', 'ok']

const REQUESTS: Request[] = Array.from({ length: 24 }, (_, i) => ({
  id: `req_${String(i + 1).padStart(2, '0')}`,
  key: i % 4 === 3 ? 'staging' : 'production',
  model: MODELS[i % 3],
  status: STATUSES[i % STATUSES.length],
  latency: 180 + ((i * 137) % 1500),
  tokens: ((i * 733) % 9000) + 300,
}))

const PERIODS = {
  '7d': { label: 'Last 7 days', requests: '1.28M', delta: '12.4%', errors: '0.42%', latency: '640 ms' },
  '30d': { label: 'Last 30 days', requests: '5.41M', delta: '8.1%', errors: '0.51%', latency: '655 ms', used: 3_100_000 },
} as const
type Period = keyof typeof PERIODS

const STATUS_BADGE = { ok: 'success', error: 'danger', pending: 'warning' } as const
const STATUS_LABEL = { ok: 'Succeeded', error: 'Failed', pending: 'Pending' } as const

export function ConsoleBlock() {
  const [period, setPeriod] = useState<Period>('7d')
  const [banner, setBanner] = useState(true)
  const [filter, setFilter] = useState('all')
  const p = PERIODS[period]

  const columns = useMemo<DataTableColumn<Request>[]>(
    () => [
      { key: 'id', header: 'Request', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
      { key: 'key', header: 'Key', sortable: true, sortValue: (r) => r.key, render: (r) => r.key },
      { key: 'model', header: 'Model', sortable: true, sortValue: (r) => r.model, render: (r) => r.model },
      { key: 'status', header: 'Status', render: (r) => <Badge variant={STATUS_BADGE[r.status]} dot>{STATUS_LABEL[r.status]}</Badge> },
      { key: 'latency', header: 'Latency', align: 'right', sortable: true, sortValue: (r) => r.latency, render: (r) => <span className="font-mono text-xs">{r.latency} ms</span> },
      { key: 'tokens', header: 'Tokens', align: 'right', sortable: true, sortValue: (r) => r.tokens, render: (r) => <span className="font-mono text-xs">{r.tokens.toLocaleString('en')}</span> },
    ],
    [],
  )

  const rows = filter === 'all' ? REQUESTS : REQUESTS.filter((r) => r.status === filter)
  const count = (s: Status) => REQUESTS.filter((r) => r.status === s).length

  return (
    <div className="flex w-full flex-col gap-5 rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-canvas)] p-5 text-[var(--mt-text-primary)] sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          {/* Give the first crumb an href, or onNavigate, to make it a link. */}
          <Breadcrumbs items={[{ id: 'org', label: 'Acme' }, { id: 'usage', label: 'Usage' }]} />
          <h2 className="text-lg font-semibold tracking-tight">Usage</h2>
        </div>
        <Select
          label="Period"
          className="w-44"
          options={Object.entries(PERIODS).map(([value, { label }]) => ({ value, label }))}
          value={period}
          onChange={(v) => setPeriod(v as Period)}
        />
      </header>

      {banner && (
        <AlertBanner
          tone="warning"
          title="You have used 92% of this month's request quota"
          description="Requests are rejected once you reach 100%."
          action={<Button size="xs" variant="outline" pill>Upgrade plan</Button>}
          dismissible
          onDismiss={() => setBanner(false)}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Requests" icon={<Zap className="h-3.5 w-3.5" />} value={p.requests} delta={{ value: p.delta, direction: 'up' }} caption={p.label} bars={[40, 55, 48, 62, 58, 71, 80]} />
        <MetricCard label="Error rate" icon={<Activity className="h-3.5 w-3.5" />} value={p.errors} delta={{ value: '0.08 pt', direction: 'down', tone: 'success' }} caption={p.label} />
        <MetricCard label="p95 latency" icon={<Gauge className="h-3.5 w-3.5" />} value={p.latency} caption="atlas-m" bars={[70, 60, 66, 52, 58, 49, 45]} />
      </div>

      <SurfaceCard className="grid gap-5 p-5 sm:grid-cols-3">
        <UsageQuotaBar label="Requests" used={920_000} limit={1_000_000} meta="Renews on the 1st" />
        <UsageQuotaBar label="Tokens" used={62_000_000} limit={100_000_000} meta="Monthly" />
        <UsageQuotaBar label="Seats" used={8} limit={10} formatValue={String} meta="Team plan" />
      </SurfaceCard>

      <DataTable
        rows={rows}
        columns={columns}
        pageSize={6}
        density="compact"
        searchPlaceholder="Search requests…"
        searchFilter={(r, q) => r.id.includes(q) || r.model.includes(q) || r.key.includes(q)}
        filters={[
          { value: 'all', label: 'All', count: REQUESTS.length },
          { value: 'ok', label: 'Succeeded', count: count('ok') },
          { value: 'error', label: 'Failed', count: count('error') },
          { value: 'pending', label: 'Pending', count: count('pending') },
        ]}
        activeFilter={filter}
        onFilterChange={setFilter}
        selectable
        bulkActions={(ids, clear) => <Button size="xs" variant="outline" pill onClick={clear}>Retry {ids.length}</Button>}
      />
    </div>
  )
}
