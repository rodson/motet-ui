import { ArrowRight } from 'lucide-react'
import { MotetMark } from 'motet-ui'
import { HomeLayout } from 'fumadocs-ui/layouts/home'
import Link from 'next/link'
import { ChatDemo } from '@/components/home/chat-demo'
import { ComponentGroups } from '@/components/home/component-groups'
import { InstallSnippet } from '@/components/home/install-snippet'
import { getDemoScript } from '@/lib/demo-script'
import { getHomeCopy } from '@/lib/home-copy'
import { GITHUB_URL, baseOptions } from '@/lib/layout.shared'

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const copy = getHomeCopy(lang)

  return (
    <HomeLayout {...baseOptions(lang)}>
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(var(--docs-dot)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black_30%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-18rem] -z-10 h-[36rem] w-[56rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--docs-glow),transparent)]"
        />
        <div className="mx-auto flex max-w-6xl flex-col items-center px-6 pb-12 pt-14 text-center md:pb-14 md:pt-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-background/60 px-3 py-1 font-mono text-[11px] tracking-wide text-fd-muted-foreground backdrop-blur">
            <MotetMark size={13} />
            {copy.eyebrow}
          </p>
          <h1 className="mt-6 max-w-4xl text-balance text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.035em] text-fd-foreground sm:text-[3.4rem] md:text-[3.9rem]">
            {copy.title}
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-[17px] leading-relaxed text-fd-muted-foreground sm:text-lg">
            {copy.lede} <span className="text-[var(--docs-subtle)]">{copy.detail}</span>
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/${lang}/docs/`}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-fd-primary px-6 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-offset-2 focus-visible:ring-offset-fd-background"
            >
              {copy.getStarted}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={GITHUB_URL}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-fd-border px-6 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
            >
              <GitHubMark className="h-4 w-4" />
              {copy.github}
            </a>
            <a
              href="https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-fd-border px-6 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
            >
              {copy.starter}
            </a>
          </div>
          <InstallSnippet copy={copy.install} className="mt-7 w-full max-w-[40rem]" />
        </div>
      </section>

      <section id="demo" aria-labelledby="demo-heading" className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
        <ChatDemo lang={lang} headingId="demo-heading" script={getDemoScript(lang)} />
      </section>

      <section
        aria-labelledby="why-heading"
        className="border-t border-fd-border bg-fd-background"
      >
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <div className="mb-10 max-w-2xl">
            <h2
              id="why-heading"
              className="text-2xl font-semibold tracking-tight text-fd-foreground sm:text-[1.75rem]"
            >
              {copy.why.heading}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-fd-muted-foreground">{copy.why.sub}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-3">
            {copy.why.items.map((item) => (
              <li key={item.title} className="rounded-xl border border-fd-border bg-fd-card/40 p-5">
                <h3 className="text-[15px] font-medium text-fd-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">{item.text}</p>
              </li>
            ))}
          </ul>
          <Link
            href={`/${lang}/docs/why-motet/`}
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-fd-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
          >
            {copy.why.link}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="groups-heading"
        className="border-t border-fd-border bg-[linear-gradient(to_bottom,var(--color-fd-card),transparent_22rem)]"
      >
        <div className="mx-auto w-full max-w-6xl px-6 py-24">
          <div className="mb-12 max-w-2xl">
            <h2
              id="groups-heading"
              className="text-2xl font-semibold tracking-tight text-fd-foreground sm:text-[1.75rem]"
            >
              {copy.groups.heading}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-fd-muted-foreground">{copy.groups.sub}</p>
          </div>
          <ComponentGroups lang={lang} copy={copy.groups} />
        </div>
      </section>

      <footer className="border-t border-fd-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 text-sm text-fd-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <MotetMark size={18} className="text-fd-foreground" />
            <span className="font-medium text-fd-foreground">Motet</span>
            <span aria-hidden="true">·</span>
            <span>{copy.footer}</span>
          </div>
          <nav className="flex items-center gap-5">
            <Link href={`/${lang}/docs/`} className="hover:text-fd-foreground">
              {copy.docs}
            </Link>
            <a href={GITHUB_URL} className="hover:text-fd-foreground">
              GitHub
            </a>
            <a href="https://www.npmjs.com/package/motet-ui" className="hover:text-fd-foreground">
              npm
            </a>
          </nav>
        </div>
      </footer>
    </HomeLayout>
  )
}
