'use client'

import { Plus } from 'lucide-react'
import {
  ApiKeyInput,
  Badge,
  Breadcrumbs,
  Button,
  DataTable,
  EmptyState,
  Input,
  Modal,
  SegmentedControl,
  SlideOverDrawer,
  type DataTableColumn,
} from 'motet-ui'
import { useMemo, useState } from 'react'

type KeyStatus = 'active' | 'expiring' | 'revoked'
interface ApiKey {
  id: string
  name: string
  secret: string
  status: KeyStatus
  lastUsed: string
  created: string
  expires: string
}

const INITIAL: ApiKey[] = [
  { id: 'key_1', name: 'production', secret: 'sk-live-3f9a1c7e5b2d4a6f8e0c', status: 'active', lastUsed: '2 minutes ago', created: 'Mar 2', expires: 'Never' },
  { id: 'key_2', name: 'staging', secret: 'sk-live-91b04d6c2e8a7f3b5d1e', status: 'active', lastUsed: 'Yesterday', created: 'Mar 14', expires: 'In 90 days' },
  { id: 'key_3', name: 'ci-runner', secret: 'sk-live-c27e8a40b9d1f635e4a7', status: 'expiring', lastUsed: '5 days ago', created: 'Jan 9', expires: 'In 6 days' },
  { id: 'key_4', name: 'old-prototype', secret: 'sk-live-5d0b3e9f1a7c2468b0d3', status: 'revoked', lastUsed: '3 months ago', created: 'Oct 21', expires: 'Revoked' },
]

const STATUS_BADGE = { active: 'success', expiring: 'warning', revoked: 'default' } as const
const STATUS_LABEL = { active: 'Active', expiring: 'Expires in 6 days', revoked: 'Revoked' } as const

/** A new secret each time. In your app the server returns it. */
let counter = 0
const newSecret = () => `sk-live-${(0x9e3779b1 * ++counter).toString(16).slice(0, 12).padEnd(12, '0')}c0ffee`

type Dialog = { kind: 'create' } | { kind: 'rotate'; id: string } | null

export function ApiKeysBlock() {
  const [keys, setKeys] = useState<ApiKey[]>(INITIAL)
  const [openId, setOpenId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [name, setName] = useState('')
  const [expiry, setExpiry] = useState<'30' | '90' | 'never'>('90')
  const [fresh, setFresh] = useState<string | null>(null) // the secret just created, shown once

  const selected = keys.find((k) => k.id === openId) ?? null

  const columns = useMemo<DataTableColumn<ApiKey>[]>(
    () => [
      { key: 'name', header: 'Name', sortable: true, sortValue: (k) => k.name, render: (k) => <span className="font-medium">{k.name}</span> },
      { key: 'secret', header: 'Key', render: (k) => <span className="font-mono text-xs text-[var(--mt-text-tertiary)]">{k.secret.slice(0, 8)}…{k.secret.slice(-4)}</span> },
      { key: 'status', header: 'Status', render: (k) => <Badge variant={STATUS_BADGE[k.status]} dot>{STATUS_LABEL[k.status]}</Badge> },
      { key: 'lastUsed', header: 'Last used', render: (k) => k.lastUsed },
      { key: 'created', header: 'Created', align: 'right', render: (k) => k.created },
    ],
    [],
  )

  const closeDialog = () => {
    setDialog(null)
    setName('')
  }

  const confirm = () => {
    if (dialog?.kind === 'create') {
      const key: ApiKey = { id: `key_${keys.length + 1}`, name: name.trim(), secret: newSecret(), status: 'active', lastUsed: 'Never', created: 'Today', expires: expiry === 'never' ? 'Never' : `In ${expiry} days` }
      setKeys((ks) => [key, ...ks])
      setFresh(key.secret)
    } else if (dialog?.kind === 'rotate') {
      const secret = newSecret()
      setKeys((ks) => ks.map((k) => (k.id === dialog.id ? { ...k, secret, status: 'active' } : k)))
      setFresh(secret)
    }
    closeDialog()
  }

  const rotating = dialog?.kind === 'rotate'

  return (
    <div className="flex w-full flex-col gap-5 rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-canvas)] p-5 text-[var(--mt-text-primary)] sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Breadcrumbs items={[{ id: 'settings', label: 'Settings' }, { id: 'keys', label: 'API keys' }]} />
          <h2 className="text-lg font-semibold tracking-tight">API keys</h2>
        </div>
        <Button leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setDialog({ kind: 'create' })}>
          Create key
        </Button>
      </header>

      {fresh && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] p-4">
          <ApiKeyInput label="Your new secret key" value={fresh} hint="Copy it now. It is not shown again." />
          <div>
            <Button size="xs" variant="ghost" onClick={() => setFresh(null)}>I have saved it</Button>
          </div>
        </div>
      )}

      <DataTable
        rows={keys}
        columns={columns}
        density="compact"
        pageSize={8}
        onRowClick={(k) => setOpenId(k.id)}
        emptyState={
          <EmptyState title="No API keys yet" description="Create a key to call the API from your own code." action={<Button onClick={() => setDialog({ kind: 'create' })}>Create key</Button>} />
        }
      />

      <SlideOverDrawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        title={selected?.name ?? ''}
        subtitle={selected?.id}
        headerBadge={selected && <Badge variant={STATUS_BADGE[selected.status]} dot>{STATUS_LABEL[selected.status]}</Badge>}
        footer={
          <>
            <Button size="sm" variant="danger" disabled={selected?.status === 'revoked'} onClick={() => selected && setKeys((ks) => ks.map((k) => (k.id === selected.id ? { ...k, status: 'revoked' } : k)))}>
              Revoke
            </Button>
            <Button size="sm" disabled={selected?.status === 'revoked'} onClick={() => selected && setDialog({ kind: 'rotate', id: selected.id })}>
              Rotate key
            </Button>
          </>
        }
      >
        {selected && (
          <div className="flex flex-col gap-5">
            <ApiKeyInput label="Secret key" value={selected.secret} />
            <dl className="flex flex-col gap-3 text-sm">
              {([['Last used', selected.lastUsed], ['Created', selected.created], ['Expires', selected.expires], ['Permissions', 'All models, read and write']] as const).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[var(--mt-border-subtle)] pb-3 last:border-0">
                  <dt className="text-[var(--mt-text-tertiary)]">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </SlideOverDrawer>

      <Modal
        open={dialog !== null}
        onClose={closeDialog}
        title={rotating ? 'Rotate this key?' : 'Create API key'}
        description={rotating ? 'A new secret replaces the old one immediately.' : 'The secret is shown once, right after you create it.'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={closeDialog}>Cancel</Button>
            <Button disabled={!rotating && !name.trim()} onClick={confirm}>{rotating ? 'Rotate' : 'Create'}</Button>
          </>
        }
      >
        {rotating ? (
          <p className="text-sm text-[var(--mt-text-secondary)]">Requests that still use the old secret will fail. Update your deploy secret first.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="prod-server" />
            <SegmentedControl
              aria-label="Expires"
              size="sm"
              value={expiry}
              onChange={setExpiry}
              options={[{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: 'never', label: 'Never' }]}
            />
          </div>
        )}
      </Modal>
    </div>
  )
}
