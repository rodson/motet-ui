'use client'

import { isValidElement, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './code-block'

export function Markdown({ text }: { text: string }): ReactNode {
  return (
    <div className="motet-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Fenced code arrives as <pre><code class="language-ts">…</code></pre>:
          // hand it to Motet's CodeBlock instead.
          pre({ children }) {
            const code = isValidElement<{ className?: string; children?: ReactNode }>(children)
              ? children.props
              : undefined
            const language = /language-([\w-]+)/.exec(code?.className ?? '')?.[1] ?? 'text'
            return (
              <CodeBlock code={String(code?.children ?? '').replace(/\n$/, '')} language={language} />
            )
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}
