import type { MetadataRoute } from 'next'
import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * GitHub Pages serves the static export under /motet-ui, so sitemap URLs are
 * absolute and carry the base path. Content is read at build time from the same
 * MDX files the docs pages are generated from (see scripts/check-export.mjs).
 */
const SITE = 'https://rodson.github.io/motet-ui'
const LANGS = ['en', 'zh'] as const

// Metadata routes must opt into static generation with `output: 'export'`.
export const dynamic = 'force-static'

function mdxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return mdxFiles(path)
    return entry.name.endsWith('.mdx') ? [path] : []
  })
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = []

  for (const lang of LANGS) {
    entries.push({ url: `${SITE}/${lang}/`, changeFrequency: 'weekly', priority: 0.9 })

    const content = join(process.cwd(), 'content', lang)
    for (const file of mdxFiles(content)) {
      const slug = relative(content, file).replace(/\.mdx$/, '').replace(/\/index$/, '')
      const route = slug === 'index' ? '' : `${slug}/`
      entries.push({
        url: `${SITE}/${lang}/docs/${route}`,
        changeFrequency: 'weekly',
        priority: slug === 'index' ? 0.8 : 0.6,
      })
    }
  }

  return entries
}
