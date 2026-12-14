import { i18nProvider } from 'fumadocs-ui/i18n'
import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { Provider } from '@/components/provider'
import { i18n, isLang } from '@/lib/i18n'
import { translations } from '@/lib/layout.shared'
import { themeSyncScript } from '@/lib/theme-sync'
import '../globals.css'

export const dynamicParams = false

export function generateStaticParams() {
  return i18n.languages.map((lang) => ({ lang }))
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** Where GitHub Pages serves the site. Link previews need absolute URLs. */
const siteOrigin = 'https://rodson.github.io'

export const metadata: Metadata = {
  title: {
    default: 'Motet — React components for AI products',
    template: '%s · Motet',
  },
  description:
    'React components for AI chat surfaces and developer consoles. One dependency, scoped CSS, no chat runtime; an optional AI SDK adapter entry.',
  icons: { icon: { url: `${basePath}/favicon.svg`, type: 'image/svg+xml' } },
  // `public/og.png` is a capture of the home page in Obsidian, 1200×630.
  openGraph: {
    siteName: 'Motet',
    images: [
      {
        url: `${siteOrigin}${basePath}/og.png`,
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'The Motet docs home page: “The chat and the console, in one voice.”',
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
}

export default async function LangLayout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>
  children: ReactNode
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  return (
    // `next-themes` adds `dark` / `light` here and the sync script mirrors it
    // to `data-mt-theme`; both change after the server render.
    <html lang={lang} className="dark" data-mt-theme="obsidian" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeSyncScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Provider i18n={i18nProvider(translations, lang)}>{children}</Provider>
      </body>
    </html>
  )
}
