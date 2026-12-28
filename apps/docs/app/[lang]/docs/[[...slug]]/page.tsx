import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page'
import { createRelativeLink } from 'fumadocs-ui/mdx'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getMDXComponents } from '@/mdx-components'
import { source } from '@/lib/source'

type Params = { lang: string; slug?: string[] }

export const dynamicParams = false

export default async function Page({ params }: { params: Promise<Params> }) {
  const { lang, slug } = await params
  const page = source.getPage(slug, lang)
  if (!page) notFound()

  const { body: MDX, toc } = await page.data.load()

  return (
    <DocsPage toc={toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} />
      </DocsBody>
    </DocsPage>
  )
}

export function generateStaticParams() {
  return source.generateParams()
}

const SITE = 'https://rodson.github.io/motet-ui'

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, slug } = await params
  const page = source.getPage(slug, lang)
  if (!page) notFound()

  // GitHub Pages serves the static export under /motet-ui; spell out absolute
  // canonical and hreflang URLs so the two locales do not compete in search.
  const route = slug?.length ? `${slug.join('/')}/` : ''
  const url = (locale: string) => `${SITE}/${locale}/docs/${route}`
  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      canonical: url(lang),
      languages: { en: url('en'), 'zh-CN': url('zh'), 'x-default': url('en') },
    },
  }
}
