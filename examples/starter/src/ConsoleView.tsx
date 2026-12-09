import {
  AlertBanner,
  ApiKeyInput,
  DataTable,
  MetricCard,
  UsageQuotaBar,
  type DataTableColumn,
} from 'motet-ui'
import { useState } from 'react'

interface Request {
  id: string
  key: string
  model: string
  latency: number
}

const ROWS: Request[] = [
  { id: 'req_01', key: 'production', model: 'atlas-m', latency: 284 },
  { id: 'req_02', key: 'staging', model: 'atlas-s', latency: 196 },
  { id: 'req_03', key: 'production', model: 'atlas-l', latency: 812 },
  { id: 'req_04', key: 'ci', model: 'atlas-s', latency: 173 },
  { id: 'req_05', key: 'production', model: 'atlas-m', latency: 305 },
]

const COLUMNS: DataTableColumn<Request>[] = [
  { key: 'id', header: 'Request', render: (r) => <span className="mono">{r.id}</span> },
  { key: 'key', header: 'Key', sortable: true, sortValue: (r) => r.key, render: (r) => r.key },
  { key: 'model', header: 'Model', render: (r) => r.model },
  {
    key: 'latency',
    header: 'Latency',
    align: 'right',
    sortable: true,
    sortValue: (r) => r.latency,
    render: (r) => `${r.latency} ms`,
  },
]

export function ConsoleView() {
  const [key, setKey] = useState('sk-demo-2f8a91c4d7e6b0')

  return (
    <section className="stack" aria-label="Developer console">
      <AlertBanner
        tone="info"
        title="Static demo data"
        description="No server and no real API key: the same components, the same theme as the Chat tab."
      />
      <div className="cards">
        <MetricCard
          label="Requests"
          value="1.28M"
          delta={{ value: '12.4%', direction: 'up' }}
          caption="Last 7 days"
          bars={[40, 55, 48, 62, 58, 71, 80]}
        />
        <MetricCard
          label="p95 latency"
          value="640 ms"
          delta={{ value: '2.1%', direction: 'down', tone: 'success' }}
          caption="atlas-m"
        />
      </div>
      <div className="panel">
        <UsageQuotaBar label="Requests" used={920_000} limit={1_000_000} meta="Renews on the 1st" />
        <UsageQuotaBar label="Tokens" used={62_000_000} limit={100_000_000} meta="Monthly" />
        <ApiKeyInput label="Production key" value={key} onChange={setKey} hint="Demo value" />
      </div>
      <DataTable
        rows={ROWS}
        columns={COLUMNS}
        pageSize={4}
        density="compact"
        searchPlaceholder="Search requests…"
        searchFilter={(r, q) => r.id.includes(q) || r.key.includes(q)}
      />
    </section>
  )
}
