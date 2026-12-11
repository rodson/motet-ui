import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CodeBlock, tokenize } from '@/components/ai/code-block'

afterEach(() => vi.restoreAllMocks())

describe('tokenize', () => {
  it('treats a python # line as a comment', () => {
    const tokens = tokenize('# hello', 'python')
    expect(tokens[0]).toMatchObject({ type: 'comment', text: '# hello' })
  })

  it('does not treat # in a TSX string as a comment', () => {
    const tokens = tokenize("const c = '#fff'", 'tsx')
    expect(tokens.some((t) => t.type === 'comment')).toBe(false)
    expect(tokens).toContainEqual({ type: 'string', text: "'#fff'" })
    expect(tokens).toContainEqual({ type: 'keyword', text: 'const' })
  })

  it('does not treat a leading # as a comment in non-hash languages', () => {
    expect(tokenize('#fff', 'css').some((t) => t.type === 'comment')).toBe(false)
    expect(tokenize('#', 'tsx').some((t) => t.type === 'comment')).toBe(false)
  })

  it('handles // comments, numbers and booleans', () => {
    const tokens = tokenize('let n = 3.5 // note', 'ts')
    expect(tokens).toContainEqual({ type: 'number', text: '3.5' })
    expect(tokens).toContainEqual({ type: 'comment', text: '// note' })
    expect(tokenize('true', 'js')[0]!.type).toBe('number')
  })

  it('handles css block comments and unknown languages', () => {
    expect(tokenize('/* a */', 'css')[0]).toMatchObject({ type: 'comment' })
    expect(tokenize('const x = 1', 'cobol').every((t) => t.type === 'plain')).toBe(true)
  })

  it('round-trips the source text', () => {
    const src = `import { a } from "b" // c\nconst d = \`e\``
    for (const line of src.split('\n')) {
      expect(tokenize(line, 'tsx').map((t) => t.text).join('')).toBe(line)
    }
  })
})

describe('CodeBlock', () => {
  it('renders line numbers, language and filename', () => {
    render(<CodeBlock code={'a\nb'} language="ts" filename="x.ts" />)
    expect(screen.getByText('ts')).toBeInTheDocument()
    expect(screen.getByText('x.ts')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('gives the default line rows an explicit table container', () => {
    render(
      <div className="motet">
        <CodeBlock code={'a\nb'} language="ts" />
      </div>,
    )
    // Anonymous table boxes around per-line `table-row` spans are fragile when
    // the code changes on every streamed token; the container must be explicit.
    expect(getComputedStyle(document.querySelector('pre > code')!).display).toBe('table')
  })

  it('keeps the highlight slot out of the table layout', () => {
    render(
      <div className="motet">
        <CodeBlock code="a" highlight={(code) => <span>{code}</span>} />
      </div>,
    )
    expect(getComputedStyle(document.querySelector('pre > code')!).display).not.toBe('table')
  })

  it('does not put a trailing newline inside each code cell', () => {
    const { container } = render(<CodeBlock code={'a\nb'} language="ts" />)
    const cells = container.querySelectorAll('.table-row > .table-cell:last-child')
    expect(Array.from(cells, (cell) => cell.textContent)).toEqual(['a', 'b'])
  })

  it('lets the highlight slot replace default output', () => {
    const highlight = vi.fn((code: string, lang: string) => (
      <span data-testid="hl">{lang}:{code}</span>
    ))
    render(<CodeBlock code="const a = 1" language="ts" highlight={highlight} />)
    expect(screen.getByTestId('hl')).toHaveTextContent('ts:const a = 1')
    expect(document.querySelector('code .font-medium')).toBeNull()
  })

  it('copies, fires onCopy each time, and reports failures', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const onCopy = vi.fn()
    render(<CodeBlock code="abc" onCopy={onCopy} />)
    await user.click(screen.getByRole('button', { name: /copy/i }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1))
    expect(writeText).toHaveBeenCalledWith('abc')
    await user.click(screen.getByRole('button', { name: /cop/i }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(2))
  })

  it('calls onCopyError when the write is rejected', async () => {
    const user = userEvent.setup()
    const err = new Error('denied')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(err) },
      configurable: true,
    })
    const onCopy = vi.fn()
    const onCopyError = vi.fn()
    render(<CodeBlock code="abc" onCopy={onCopy} onCopyError={onCopyError} />)
    await user.click(screen.getByRole('button', { name: /copy/i }))
    await waitFor(() => expect(onCopyError).toHaveBeenCalledWith(err))
    expect(onCopy).not.toHaveBeenCalled()
  })

  it('reports an unavailable clipboard', async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    const onCopyError = vi.fn()
    render(<CodeBlock code="abc" onCopyError={onCopyError} />)
    await user.click(screen.getByRole('button', { name: /copy/i }))
    expect(onCopyError).toHaveBeenCalled()
  })

  it('shows Run only when runnable and calls onRun; output only when provided', async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    const { rerender } = render(<CodeBlock code="a" onRun={onRun} />)
    expect(screen.queryByRole('button', { name: /run/i })).toBeNull()
    rerender(<CodeBlock code="a" runnable onRun={onRun} />)
    await user.click(screen.getByRole('button', { name: /run/i }))
    expect(onRun).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('stdout')).toBeNull()
    rerender(
      <CodeBlock code="a" runnable runOutput="hi" runStatus={{ exitCode: 0, durationMs: 24 }} />,
    )
    expect(screen.getByText('stdout')).toBeInTheDocument()
    expect(screen.getByText('hi')).toBeInTheDocument()
    expect(screen.getByText('Exit 0 · 24ms')).toBeInTheDocument()
  })

  it('has no a11y violations', async () => {
    const { container } = render(
      <CodeBlock code={'const a = 1'} filename="a.ts" runnable runOutput="ok" />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
