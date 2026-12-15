'use client'

import { isValidElement, memo, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './code-block'

// The few hast fields the newline pass reads. Typed here rather than imported
// from `hast`: `registry/build.mjs` turns every bare import into a dependency.
interface HastNode {
  type: string
  tagName?: string
  value?: string
  children?: HastNode[]
}

// Elements that sit inside a line of text. Anything else the Markdown parser
// emits (p, li, ul, pre…) starts its own line.
const PHRASING = new Set(
  'a abbr b br code del em i img input kbd mark s small span strong sub sup u'.split(' '),
)

const isFlow = (node: HastNode | undefined): boolean =>
  node?.type === 'element' && !PHRASING.has(node.tagName ?? '')

/**
 * The Markdown-to-HTML step puts a "\n" text node between flow elements
 * (around every li, between paragraphs, inside blockquotes) and after every
 * hard break's `<br>`. `.motet-markdown` keeps newlines with
 * `white-space: pre-line`, so each of those would draw an empty line. Drop the
 * ones next to a flow element, at the edge of a flow parent or after a `<br>`;
 * a "\n" between two runs of text is a real soft break and stays.
 */
function dropFlowNewlines() {
  const walk = (node: HastNode): void => {
    if (!node.children || node.tagName === 'pre') return
    const flowParent = node.type === 'root' || isFlow(node)
    node.children = node.children.filter((child, i, all) => {
      if (child.type !== 'text' || child.value !== '\n') return true
      const prev = all[i - 1]
      const atEdge = i === 0 || i === all.length - 1
      return !(
        (flowParent && atEdge) ||
        isFlow(prev) ||
        isFlow(all[i + 1]) ||
        prev?.tagName === 'br'
      )
    })
    node.children.forEach(walk)
  }
  return walk
}

// Fenced code arrives as <pre><code class="language-ts">…</code></pre>: hand it
// to Motet's CodeBlock instead. Defined once at module scope so React keeps the
// same CodeBlock (copy state, scroll position) across renders and chunks.
function MarkdownPre({ children }: { children?: ReactNode }): ReactNode {
  const code = isValidElement<{ className?: string; children?: ReactNode }>(children)
    ? children.props
    : undefined
  const language = /language-(\S+)/.exec(code?.className ?? '')?.[1] ?? 'text'
  return (
    <CodeBlock
      className="motet-markdown-code"
      code={String(code?.children ?? '').replace(/\n$/, '')}
      language={language}
    />
  )
}

const remarkPlugins = [remarkGfm]
const rehypePlugins = [dropFlowNewlines]
const components: Components = { pre: MarkdownPre }
// Images would load from whatever URL the reply names, without a click: a
// reply could send data to any server. They are dropped, alt text included.
const disallowedElements = ['img']

/** Re-parses only when `text` changes, so finished replies cost nothing per chunk. */
export const Markdown = memo(function Markdown({ text }: { text: string }): ReactNode {
  return (
    <div className="motet-markdown">
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
        disallowedElements={disallowedElements}
        unwrapDisallowed
      >
        {text}
      </ReactMarkdown>
    </div>
  )
})
