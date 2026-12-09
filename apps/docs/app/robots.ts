import type { MetadataRoute } from 'next'

/** The static export has no middleware, so robots.txt is generated at build time. */
export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: 'https://rodson.github.io/motet-ui/sitemap.xml',
  }
}
