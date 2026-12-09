import { createFromSource } from 'fumadocs-core/search/server'
import { source } from '@/lib/source'

// Pre-rendered to a static index at build time (`output: 'export'` has no
// server); `components/search.tsx` downloads it and searches in the browser.
// The default multilingual tokenizer covers both English and Chinese.
export const revalidate = false
export const { staticGET: GET } = createFromSource(source)
