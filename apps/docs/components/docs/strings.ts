'use client'

import { useI18n } from 'fumadocs-ui/contexts/i18n'

/**
 * UI strings for the docs page furniture (Preview, PropsTable, InstallTabs).
 * The locale comes from Fumadocs' i18n context, so MDX pages never pass it.
 * Theme names, commands and code stay in Latin script in both locales.
 */
const STRINGS = {
  en: {
    preview: 'Preview',
    previewTheme: 'Preview theme',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    required: 'required',
    install: 'Install',
    npmNote: 'Render inside an element with className="motet", or inside MotetProvider.',
    shadcnNote: 'Needs Tailwind v4. Pulls in motet-theme and follows your app’s .dark class.',
    requirements: 'Requirements',
  },
  zh: {
    preview: '预览',
    previewTheme: '预览主题',
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
    required: '必填',
    install: '安装',
    npmNote: '组件需渲染在带 className="motet" 的元素或 MotetProvider 之内。',
    shadcnNote: '需要 Tailwind v4。会一并安装 motet-theme，主题跟随应用的 .dark 类名。',
    requirements: '环境要求',
  },
} as const

export type DocsLang = keyof typeof STRINGS
export type DocsStrings = (typeof STRINGS)[DocsLang]

/** The current docs locale: `zh` or `en` (the default, also outside a provider). */
export function useDocsLang(): DocsLang {
  return useI18n().locale === 'zh' ? 'zh' : 'en'
}

export function useDocsStrings(): DocsStrings {
  return STRINGS[useDocsLang()]
}
