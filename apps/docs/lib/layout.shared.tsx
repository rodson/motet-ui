import { MotetMark } from 'motet-ui'
import { uiTranslations } from 'fumadocs-ui/i18n'
import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared'
import { getHomeCopy } from './home-copy'
import { i18n } from './i18n'

export const GITHUB_URL = 'https://github.com/rodson/motet-ui'

/** Fumadocs UI strings. English is built in; Simplified Chinese is ours. */
export const translations = i18n
  .translations()
  .extend(uiTranslations())
  .add({
    en: { displayName: 'English' },
    zh: {
      displayName: '简体中文',
      'Back to Home(404 not found page)': '返回首页',
      'Choose a language(language switcher)': '选择语言',
      'Close Search(search dialog)(aria-label)': '关闭搜索',
      'Close Sidebar(aria-label)': '关闭侧边栏',
      'Close Sidebar(sidebar)(aria-label)': '关闭侧边栏',
      'Collapse Sidebar(sidebar)(aria-label)': '收起侧边栏',
      'Copied Anchor Link(heading anchor)(aria-label)': '已复制链接',
      'Copied Text(code block)(aria-label)': '已复制',
      'Copy Anchor Link(heading anchor)(aria-label)': '复制链接',
      'Copy Text(code block)(aria-label)': '复制',
      'Dark(theme switcher)(aria-label)': '深色',
      'Edit on GitHub(edit page)': '在 GitHub 上编辑',
      'Hide Sidebar(sidebar)': '隐藏侧边栏',
      'Last updated on(page footer)': '最后更新于',
      'Light(theme switcher)(aria-label)': '浅色',
      'Next Page(pagination)': '下一页',
      'No Headings(table of contents)': '没有标题',
      'No results found(search dialog)': '没有找到结果',
      'On this page(table of contents)': '本页目录',
      'Open Search(search trigger)(aria-label)': '打开搜索',
      'Open Sidebar(sidebar)(aria-label)': '打开侧边栏',
      'Page Not Found(404 not found page)': '页面不存在',
      'Previous Page(pagination)': '上一页',
      'Search failed(search dialog)': '搜索失败',
      'Search(search dialog)': '搜索',
      'Search(search trigger)': '搜索文档',
      'Show Sidebar(sidebar)': '显示侧边栏',
      'Skip to Content(skip link)': '跳到正文',
      'System(theme switcher)(aria-label)': '跟随系统',
      'Table of Contents(inline table of contents)': '目录',
      'The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.(404 not found page)':
        '你要找的页面可能已被移除、改名，或暂时不可用。',
      'Toggle Menu(home layout header)(aria-label)': '切换菜单',
      'Toggle Theme(theme switcher)(aria-label)': '切换主题',
    },
  })

export function baseOptions(lang: string): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <MotetMark size={22} />
          <span className="text-[15px] font-semibold tracking-tight">Motet</span>
        </>
      ),
      url: `/${lang}/`,
    },
    githubUrl: GITHUB_URL,
    links: [
      { text: getHomeCopy(lang).docs, url: `/${lang}/docs/`, active: 'nested-url' },
    ],
  }
}
