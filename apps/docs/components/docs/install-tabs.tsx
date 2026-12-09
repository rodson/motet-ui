'use client'

import { Tab, Tabs } from 'fumadocs-ui/components/tabs'
import Link from 'next/link'
import { NPM_INSTALL, npmImports, shadcnImports, shadcnInstall } from '@/lib/install'
import { findComponentPage } from '@/lib/page-manifest'
import { CopyButton } from './copy-button'
import { useDocsLang, useDocsStrings } from './strings'

export interface InstallTabsProps {
  /**
   * The component, by its exported name (`ChatMessage`). It must be in
   * `lib/page-manifest.ts`, which supplies the registry item name for the
   * shadcn URL; an unknown name fails the build.
   */
  component: string
}

/**
 * The install block on a component page: an npm tab and a shadcn tab, each
 * with its command, the import it leads to, and a copy button. Prerequisites
 * are stated once, in Getting started, and linked from both tabs.
 *
 * Both panels are rendered into the static HTML (only one is shown), and the
 * reader's choice is remembered across pages.
 */
export function InstallTabs({ component }: InstallTabsProps) {
  const t = useDocsStrings()
  const lang = useDocsLang()
  const page = findComponentPage(component)
  if (!page) {
    throw new Error(
      `InstallTabs: unknown component "${component}". Use an exported name listed in lib/page-manifest.ts.`,
    )
  }
  const requirements = `/${lang}/docs/getting-started/#requirements`

  return (
    <Tabs items={['npm', 'shadcn']} groupId="motet-install" persist>
      <Tab value="npm" forceMount className="flex flex-col gap-2">
        <Snippet code={NPM_INSTALL} command />
        <Snippet code={npmImports(page.name)} />
        <Note href={requirements} link={t.requirements}>
          {t.npmNote}
        </Note>
      </Tab>
      <Tab value="shadcn" forceMount className="flex flex-col gap-2">
        <Snippet code={shadcnInstall(page.registry)} command />
        <Snippet code={shadcnImports(page.name, page.registry)} />
        <Note href={requirements} link={t.requirements}>
          {t.shadcnNote}
        </Note>
      </Tab>
    </Tabs>
  )
}

function Snippet({ code, command = false }: { code: string; command?: boolean }) {
  return (
    <div className="not-prose flex items-start gap-1 rounded-lg border border-fd-border bg-fd-card py-1 pe-1 ps-3.5">
      <pre className="min-w-0 flex-1 overflow-x-auto py-1.5 font-mono text-[13px] leading-relaxed text-fd-foreground [scrollbar-width:thin]">
        {command && (
          <span className="select-none text-fd-muted-foreground" aria-hidden="true">
            ${' '}
          </span>
        )}
        <code>{code}</code>
      </pre>
      <CopyButton value={code} />
    </div>
  )
}

function Note({ href, link, children }: { href: string; link: string; children: string }) {
  return (
    <p className="not-prose mt-1 text-[13px] leading-relaxed text-fd-muted-foreground">
      {children}{' '}
      <Link
        href={href}
        className="font-medium text-fd-foreground underline decoration-fd-border underline-offset-4 transition-colors hover:decoration-fd-foreground"
      >
        {link} →
      </Link>
    </p>
  )
}
