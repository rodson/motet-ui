'use client'

import { ArrowRight } from 'lucide-react'
import {
  Badge,
  Button,
  ChatMessage,
  Kbd,
  ProcessTimeline,
  Switch,
  UsageQuotaBar,
  type ChatMessagePart,
} from 'motet-ui'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { MotetSurface } from '@/components/motet-surface'
import type { ComponentGroup, HomeCopy } from '@/lib/home-copy'

/** A short finished turn: two steps and an answer, at vignette size. */
const VIGNETTE_TURN: ChatMessagePart[] = [
  {
    type: 'process',
    status: 'done',
    durationSeconds: 2,
    steps: [
      { id: 'query', kind: 'command', label: 'Ran usage.query, 7 days' },
      { id: 'note', kind: 'note', label: 'Spend is down 12% since caching.' },
    ],
  },
  { type: 'text', text: 'Spend dropped 12% after caching shipped.' },
]

/** A few live components per group, so the grid shows the look, not just names. */
const VIGNETTES: Record<ComponentGroup['id'], ReactNode> = {
  foundation: (
    <div className="flex w-full max-w-[300px] flex-col gap-3.5">
      <div className="flex items-center gap-2">
        <Button size="sm">Deploy</Button>
        <Button size="sm" variant="outline">
          Preview
        </Button>
        <Kbd className="ml-auto">⌘K</Kbd>
      </div>
      <div className="flex items-center justify-between">
        <Switch defaultChecked size="sm" label="Stream responses" />
        <Badge variant="success" dot>
          Live
        </Badge>
      </div>
    </div>
  ),
  ai: (
    <div className="flex w-full max-w-[300px] flex-col gap-3">
      <ChatMessage id="vignette" role="assistant" parts={VIGNETTE_TURN} className="text-[13px]" />
      <ProcessTimeline
        status="running"
        durationSeconds={null}
        steps={[{ id: 'fetch', kind: 'search', label: 'Searching the docs' }]}
      />
    </div>
  ),
  console: (
    <div className="flex w-full max-w-[300px] flex-col gap-3">
      <UsageQuotaBar label="Tokens this month" used={7_400_000} limit={10_000_000} />
      <UsageQuotaBar label="Requests today" used={18_200} limit={50_000} />
    </div>
  ),
}

export function ComponentGroups({ lang, copy }: { lang: string; copy: HomeCopy['groups'] }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {copy.items.map((group) => (
        <article
          key={group.id}
          className="group flex flex-col overflow-hidden rounded-2xl border border-fd-border bg-fd-card transition-colors hover:border-fd-ring"
        >
          <MotetSurface
            aria-hidden="true"
            inert
            className="flex h-44 items-center justify-center border-b border-[var(--mt-border-subtle)] px-6 motet-bg-dot-grid"
          >
            {VIGNETTES[group.id]}
          </MotetSurface>
          <div className="flex flex-1 flex-col p-6">
            <h3 className="text-base font-semibold tracking-tight text-fd-foreground">{group.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">{group.description}</p>
            <ul className="mt-5 flex flex-wrap gap-1.5">
              {group.components.map((name) => (
                <li
                  key={name}
                  className="rounded-md border border-fd-border px-1.5 py-0.5 font-mono text-[11px] text-fd-muted-foreground"
                >
                  {name}
                </li>
              ))}
            </ul>
            <Link
              href={`/${lang}/docs/`}
              className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium text-fd-foreground"
            >
              {copy.browse}
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </article>
      ))}
    </div>
  )
}
