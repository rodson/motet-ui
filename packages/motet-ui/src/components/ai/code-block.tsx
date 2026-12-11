'use client'

import { Check, Copy, Play, Terminal } from 'lucide-react'
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export type TokenType = 'comment' | 'string' | 'number' | 'keyword' | 'plain'
export interface Token {
  type: TokenType
  text: string
}

interface LanguageRules {
  /** Line-comment openers; `#` is only ever listed for languages where it is a comment. */
  line: string[]
  blockComment?: [string, string]
  keywords: Set<string>
  /** `true`/`false`/`null`-style literals, painted like numbers. */
  literals: Set<string>
}

const set = (words: string) => new Set(words.split(' '))

const JS_KEYWORDS = set(
  'import export from const let var return function async await interface type default class extends implements new if else for while do of in as switch case break continue throw try catch finally typeof void enum public private readonly yield',
)
const JS_LITERALS = set('true false null undefined')

const JS: LanguageRules = {
  line: ['//'],
  blockComment: ['/*', '*/'],
  keywords: JS_KEYWORDS,
  literals: JS_LITERALS,
}

const RULES: Record<string, LanguageRules> = {
  ts: JS,
  tsx: JS,
  js: JS,
  jsx: JS,
  json: { line: [], keywords: set(''), literals: set('true false null') },
  css: { line: [], blockComment: ['/*', '*/'], keywords: set('import media supports'), literals: set('') },
  bash: {
    line: ['#'],
    keywords: set('if then fi else elif for do done while case esac function export echo cd'),
    literals: set('true false'),
  },
  python: {
    line: ['#'],
    keywords: set(
      'def class return if elif else for while in not and or is import from as with try except finally raise pass lambda yield async await',
    ),
    literals: set('True False None'),
  },
  html: { line: [], blockComment: ['<!--', '-->'], keywords: set(''), literals: set('') },
}

const ALIASES: Record<string, string> = {
  typescript: 'ts',
  javascript: 'js',
  py: 'python',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
}

const IDENT_START = /[A-Za-z_$]/
const IDENT = /[A-Za-z0-9_$]/
const DIGIT = /[0-9]/

/**
 * Splits one line of source into tokens. Deliberately small: no multi-line
 * state, no regex literals. Unknown languages come back as a single plain
 * token. Concatenating `text` of every token always yields the input.
 */
export function tokenize(line: string, language: string): Token[] {
  const lang = language.toLowerCase()
  const rules = RULES[ALIASES[lang] ?? lang]
  if (!rules) return [{ type: 'plain', text: line }]

  const tokens: Token[] = []
  let plain = ''
  const flush = () => {
    if (plain) tokens.push({ type: 'plain', text: plain })
    plain = ''
  }
  const push = (type: TokenType, text: string) => {
    flush()
    tokens.push({ type, text })
  }

  let i = 0
  while (i < line.length) {
    const ch = line[i]!

    // Comments. `#` in hash languages only opens one at the start of a word, so
    // `${#arr[@]}` or `echo a#b` are left alone.
    const opener = rules.line.find((o) => {
      if (!line.startsWith(o, i)) return false
      return o !== '#' || i === 0 || /\s/.test(line[i - 1]!)
    })
    if (opener) {
      push('comment', line.slice(i))
      break
    }
    if (rules.blockComment && line.startsWith(rules.blockComment[0], i)) {
      const end = line.indexOf(rules.blockComment[1], i + rules.blockComment[0].length)
      const stop = end === -1 ? line.length : end + rules.blockComment[1].length
      push('comment', line.slice(i, stop))
      i = stop
      continue
    }

    if (ch === "'" || ch === '"' || ch === '`') {
      let j = i + 1
      while (j < line.length && line[j] !== ch) j += line[j] === '\\' ? 2 : 1
      const stop = Math.min(j + 1, line.length)
      push('string', line.slice(i, stop))
      i = stop
      continue
    }

    if (IDENT_START.test(ch)) {
      let j = i + 1
      while (j < line.length && IDENT.test(line[j]!)) j++
      const word = line.slice(i, j)
      if (rules.keywords.has(word)) push('keyword', word)
      else if (rules.literals.has(word)) push('number', word)
      else plain += word
      i = j
      continue
    }

    if (DIGIT.test(ch)) {
      let j = i + 1
      while (j < line.length && DIGIT.test(line[j]!)) j++
      if (line[j] === '.' && DIGIT.test(line[j + 1] ?? '')) {
        j++
        while (j < line.length && DIGIT.test(line[j]!)) j++
      }
      push('number', line.slice(i, j))
      i = j
      continue
    }

    plain += ch
    i++
  }
  flush()
  return tokens
}

const tokenClass: Record<TokenType, string> = {
  comment: 'text-[var(--mt-text-tertiary)] italic',
  keyword: 'font-medium text-[var(--mt-text-primary)] opacity-90',
  string: 'text-[var(--mt-status-success)]',
  number: 'text-[var(--mt-status-warning)]',
  plain: 'text-[var(--mt-text-secondary)]',
}

export interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  code: string
  language?: string
  filename?: string
  /** Shows the Run button. Running is up to the host: handle `onRun`. */
  runnable?: boolean
  onRun?: () => void
  /** Output shown in the stdout panel. The panel is absent while this is undefined. */
  runOutput?: ReactNode
  runStatus?: { exitCode?: number; durationMs?: number }
  /**
   * Replaces the built-in tokenizer. Receives the whole source and renders it
   * in place of the default line-by-line output (line numbers are not drawn).
   */
  highlight?: (code: string, language: string) => ReactNode
  /** Fires after each successful copy. */
  onCopy?: () => void
  /** Fires when the clipboard is unavailable or the write is rejected. */
  onCopyError?: (error: unknown) => void
  /** How long the "copied" state shows before resetting itself. */
  copiedResetMs?: number
}

export const CodeBlock = forwardRef<HTMLDivElement, CodeBlockProps>(function CodeBlock(
  {
    code,
    language = 'tsx',
    filename,
    runnable = false,
    onRun,
    runOutput,
    runStatus,
    highlight,
    onCopy,
    onCopyError,
    copiedResetMs = 1800,
    className,
    ...props
  },
  ref,
) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  const handleCopy = () => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (!clipboard) {
      onCopyError?.(new Error('Clipboard is not available'))
      return
    }
    clipboard.writeText(code).then(
      () => {
        if (mounted.current) {
          setCopied(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setCopied(false), copiedResetMs)
        }
        onCopy?.()
      },
      (error: unknown) => onCopyError?.(error),
    )
  }

  const lines = code.trimEnd().split('\n')
  const status = runStatus
    ? [
        runStatus.exitCode !== undefined ? `Exit ${runStatus.exitCode}` : undefined,
        runStatus.durationMs !== undefined ? `${runStatus.durationMs}ms` : undefined,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  const failed = runStatus?.exitCode !== undefined && runStatus.exitCode !== 0

  return (
    <div
      ref={ref}
      className={cn(
        'w-full overflow-hidden rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-code)]',
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--mt-border-subtle)] bg-[var(--mt-bg-code-header)] px-3.5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal
            className="h-3.5 w-3.5 text-[var(--mt-text-tertiary)] shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--mt-text-secondary)]">
            {language}
          </span>
          {filename && (
            <>
              <span className="text-[var(--mt-text-muted)]" aria-hidden="true">
                /
              </span>
              <span className="font-mono text-[11px] text-[var(--mt-text-tertiary)] truncate">
                {filename}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {runnable && (
            <button
              type="button"
              onClick={() => onRun?.()}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--mt-text-secondary)] hover:text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>Run</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--mt-text-secondary)] hover:text-[var(--mt-text-primary)] hover:bg-[var(--mt-bg-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[var(--mt-status-success)]" aria-hidden="true" />
                <span className="text-[var(--mt-status-success)]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Focusable so keyboard users can scroll long lines. */}
      <div
        className="overflow-x-auto px-4 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--mt-border-strong)]"
        role="region"
        aria-label={filename ?? `${language} code`}
        tabIndex={0}
      >
        <pre className="font-mono text-[12.5px] leading-[1.65] text-[var(--mt-text-primary)]">
          {/* The line rows need an explicit table parent: anonymous table boxes
              around `table-row` spans repaint badly while code streams in. The
              highlight slot renders arbitrary nodes, so it keeps inline layout. */}
          <code className={highlight ? undefined : 'table'}>
            {highlight
              ? highlight(code, language)
              : lines.map((line, i) => (
                  <span key={i} className="table-row">
                    <span
                      aria-hidden="true"
                      className="table-cell select-none pr-4 text-right text-[11px] text-[var(--mt-text-muted)]"
                    >
                      {i + 1}
                    </span>
                    <span className="table-cell whitespace-pre">
                      {tokenize(line, language).map((token, idx) => (
                        <span key={idx} className={tokenClass[token.type]}>
                          {token.text}
                        </span>
                      ))}
                    </span>
                  </span>
                ))}
          </code>
        </pre>
      </div>

      {runOutput !== undefined && (
        <div className="border-t border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)] px-4 py-2.5 font-mono text-xs text-[var(--mt-text-secondary)] motet-animate-fade-in">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[var(--mt-text-tertiary)] mb-1">
            <span>stdout</span>
            {status && (
              <span
                className={
                  failed ? 'text-[var(--mt-status-danger)]' : 'text-[var(--mt-status-success)]'
                }
              >
                {status}
              </span>
            )}
          </div>
          <div role="status">{runOutput}</div>
        </div>
      )}
    </div>
  )
})
