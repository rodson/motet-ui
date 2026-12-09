import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ServerCodeBlock } from 'fumadocs-ui/components/codeblock.rsc'

export type BlockName = 'chat-page' | 'console' | 'api-keys'

/**
 * The source of a block, read from `components/blocks/<name>.tsx` at build
 * time, so the code on the page is the code that renders above it: there is
 * no second copy to drift. Server component; the file is read during the
 * static export and never at runtime.
 */
export async function BlockSource({ name }: { name: BlockName }) {
  const code = await readFile(join(process.cwd(), 'components', 'blocks', `${name}.tsx`), 'utf8')
  return (
    <ServerCodeBlock
      lang="tsx"
      code={code.trim()}
      themes={{ light: 'github-light', dark: 'github-dark' }}
      codeblock={{ title: `${name}.tsx` }}
    />
  )
}
