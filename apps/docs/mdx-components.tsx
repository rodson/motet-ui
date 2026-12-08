import { Step, Steps } from 'fumadocs-ui/components/steps'
import { Tab, Tabs } from 'fumadocs-ui/components/tabs'
import defaultMdxComponents from 'fumadocs-ui/mdx'
import type { MDXComponents } from 'mdx/types'
import { InstallTabs } from '@/components/docs/install-tabs'
import { Preview } from '@/components/docs/preview'
import { PropsTable } from '@/components/docs/props-table'

/**
 * Components every docs page can use without importing them: Fumadocs'
 * defaults (code blocks, Callout, Cards, headings…), its Tabs and Steps, and
 * Motet's page furniture. Page-specific demos are imported by the page itself
 * (from `components/previews/*`), so this list stays short and every page
 * compiles fast.
 */
export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Tabs,
    Tab,
    Steps,
    Step,
    Preview,
    PropsTable,
    InstallTabs,
    ...components,
  } satisfies MDXComponents
}

export const useMDXComponents = getMDXComponents

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>
}
