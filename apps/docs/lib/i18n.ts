import { defineI18n } from 'fumadocs-core/i18n'

/**
 * English is the default, Simplified Chinese the other locale. Every URL keeps
 * its locale prefix (`/en/…`, `/zh/…`): a static export has no middleware to
 * hide or negotiate it. Content lives in `content/<lang>/` with identical slugs.
 */
export const i18n = defineI18n({
  defaultLanguage: 'en',
  languages: ['en', 'zh'],
  parser: 'dir',
})

export type Lang = (typeof i18n.languages)[number]

export function isLang(value: string): value is Lang {
  return (i18n.languages as string[]).includes(value)
}
