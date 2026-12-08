/**
 * The component pages the docs must have, per locale: one per public
 * component, grouped as the library's entry points are (`motet-ui/foundation`,
 * `/ai`, `/console`). The list is fixed by the public barrels, not by taste;
 * `tests/content-coverage.test.tsx` checks it against them.
 *
 * It is also the single source for sidebar order: each group's
 * `content/<lang>/components/<group>/meta.json` must list its written pages in
 * this order, or the coverage test fails.
 *
 * A page lives at `content/<lang>/components/<group>/<slug>.mdx` and is served
 * at `/<lang>/docs/components/<group>/<slug>/`.
 */

export type ComponentGroup = 'foundation' | 'ai' | 'console'

export const COMPONENT_GROUPS: readonly ComponentGroup[] = ['foundation', 'ai', 'console']

export interface ComponentPage<Name extends string = string> {
  /** The exported component name, e.g. `ChatMessage`. */
  name: Name
  group: ComponentGroup
  /** The page slug: the name in kebab case, e.g. `chat-message`. */
  slug: string
  /**
   * The shadcn registry item, which is the library source file the component
   * lives in (`components/<group>/<registry>.tsx`). Usually the slug;
   * `MotetProvider` lives in `provider.tsx`.
   */
  registry: string
}

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

function page<const Name extends string>(
  name: Name,
  group: ComponentGroup,
  registry: string = kebab(name),
): ComponentPage<Name> {
  return { name, group, slug: kebab(name), registry }
}

export const COMPONENT_PAGES = [
  // Foundation (16)
  page('ApiKeyInput', 'foundation'),
  page('Badge', 'foundation'),
  page('BrandGlyph', 'foundation'),
  page('Button', 'foundation'),
  page('Input', 'foundation'),
  page('Kbd', 'foundation'),
  page('MotetMark', 'foundation'),
  page('MotetProvider', 'foundation', 'provider'),
  page('SegmentedControl', 'foundation'),
  page('Slider', 'foundation'),
  page('Switch', 'foundation'),
  page('SurfaceCard', 'foundation'),
  page('Tabs', 'foundation'),
  page('Toast', 'foundation'),
  page('Tooltip', 'foundation'),
  page('Typography', 'foundation'),
  // AI (11). InlineCitation is a section of SourceCitations, StreamingCursor of StreamingText.
  page('ChatMessage', 'ai'),
  page('CodeBlock', 'ai'),
  page('CommandPalette', 'ai'),
  page('ModelSelector', 'ai'),
  page('PromptComposer', 'ai'),
  page('PromptStarterGrid', 'ai'),
  page('SourceCitations', 'ai'),
  page('StreamingText', 'ai'),
  page('ThinkingAccordion', 'ai'),
  page('ToolCallCard', 'ai'),
  page('VoiceWave', 'ai'),
  // Console (10)
  page('AlertBanner', 'console'),
  page('Breadcrumbs', 'console'),
  page('DataTable', 'console'),
  page('EmptyState', 'console'),
  page('MetricCard', 'console'),
  page('Modal', 'console'),
  page('Pagination', 'console'),
  page('Select', 'console'),
  page('SlideOverDrawer', 'console'),
  page('UsageQuotaBar', 'console'),
] as const

export type ComponentName = (typeof COMPONENT_PAGES)[number]['name']

/**
 * Component names that have no page yet, in either locale. Task 9 writes the
 * pages in slices (9b foundation, 9c ai, 9d console): each slice removes the
 * names it writes, in the same change as the pages, and 9d leaves this empty.
 * The coverage test fails if a written page is still listed here, or if a
 * manifest name is neither written nor listed.
 */
export const UNWRITTEN: readonly ComponentName[] = [
  // foundation (9b)
  'ApiKeyInput',
  'Badge',
  'BrandGlyph',
  'Button',
  'Input',
  'Kbd',
  'MotetMark',
  'MotetProvider',
  'SegmentedControl',
  'Slider',
  'Switch',
  'SurfaceCard',
  'Tabs',
  'Toast',
  'Tooltip',
  'Typography',
  // ai (9c)
  'ChatMessage',
  'CodeBlock',
  'CommandPalette',
  'ModelSelector',
  'PromptComposer',
  'PromptStarterGrid',
  'SourceCitations',
  'StreamingText',
  'ThinkingAccordion',
  'ToolCallCard',
  'VoiceWave',
  // console (9d)
  'AlertBanner',
  'Breadcrumbs',
  'DataTable',
  'EmptyState',
  'MetricCard',
  'Modal',
  'Pagination',
  'Select',
  'SlideOverDrawer',
  'UsageQuotaBar',
]

export function findComponentPage(name: string): ComponentPage<ComponentName> | undefined {
  return COMPONENT_PAGES.find((p) => p.name === name)
}
