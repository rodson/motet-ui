import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Markdown } from '@/components/ai/markdown'

// remark-gfm's attacher runs once per parse, so counting its calls counts how
// often the renderer re-parses. The real plugin still does the work.
const parses = vi.hoisted(() => ({ count: 0 }))
vi.mock('remark-gfm', async (importOriginal) => {
  const { default: remarkGfm } = await importOriginal<typeof import('remark-gfm')>()
  return {
    default: function (this: unknown, ...args: Parameters<typeof remarkGfm>) {
      parses.count++
      return remarkGfm.apply(this as never, args)
    },
  }
})

const FLOW = new Set(['P', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'TABLE', 'HR', 'DIV'])
const isBlank = (node: ChildNode | undefined) =>
  node?.nodeType === Node.TEXT_NODE && !node.textContent!.trim()
const isFlow = (node: ChildNode | undefined) => node instanceof Element && FLOW.has(node.tagName)

/** Whitespace-only text nodes that `white-space: pre-line` would draw as an empty line. */
function blankLines(root: Element): string[] {
  const found: string[] = []
  for (const parent of [root, ...root.querySelectorAll('ul, ol, li, blockquote')]) {
    const nodes = Array.from(parent.childNodes)
    nodes.forEach((node, i) => {
      if (!isBlank(node)) return
      const atEdge = i === 0 || i === nodes.length - 1
      if (atEdge || isFlow(nodes[i - 1]) || isFlow(nodes[i + 1])) {
        found.push(`${parent.tagName.toLowerCase()}[${i}]`)
      }
    })
  }
  return found
}

describe('Markdown', () => {
  it('renders headings, emphasis and lists', () => {
    render(<Markdown text={'# Title\n\nSome **bold** text.\n\n- a\n- b'} />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Title')
    expect(screen.getByText('bold').tagName).toBe('STRONG')
    expect(screen.getAllByRole('listitem')[0]!.tagName).toBe('LI')
  })

  it('renders gfm tables, task lists and strikethrough', () => {
    const { container } = render(
      <Markdown
        text={
          '| a | b |\n| - | - |\n| 1 | 2 |\n\n- [x] done\n\n~~gone~~'
        }
      />,
    )

    expect(container.querySelector('table')).not.toBeNull()
    expect(container.querySelector('input[type="checkbox"]')).not.toBeNull()
    expect(container.querySelector('del')).toHaveTextContent('gone')
  })

  it('hands fenced code to CodeBlock', () => {
    const { container } = render(<Markdown text={'```ts\nconst a = 1\n```'} />)

    // CodeBlock lowercases the language in the DOM; uppercase is CSS only.
    expect(screen.getByText('ts')).toBeInTheDocument()
    expect(container).toHaveTextContent('const a = 1')
    expect(container.firstElementChild).toHaveClass('motet-markdown')
  })

  it('escapes raw html and unsafe urls', () => {
    const { container } = render(
      <Markdown text={'<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1))'} />,
    )

    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('a')?.getAttribute('href')).not.toMatch(/^javascript:/)
    expect(container).toHaveTextContent('<img src=x onerror=alert(1)>')
    expect(screen.getByText('click')).toBeInTheDocument()
  })

  it('tolerates half-open markdown syntax', () => {
    const unfinished = render(<Markdown text={'**unfinished'} />)
    expect(unfinished.container).toHaveTextContent('**unfinished')
    unfinished.unmount()

    // An unclosed fence runs to the end of the text and is already a CodeBlock.
    const openFence = render(<Markdown text={'```ts\nconst a = 1'} />)
    expect(openFence.container.querySelector('[role="region"]')).not.toBeNull()
    expect(openFence.container).toHaveTextContent('const a = 1')
  })

  it('leaves no newline nodes between blocks for pre-line to draw', () => {
    const { container } = render(
      <Markdown
        text={
          'Intro\n\n- one\n- two\n  - nested\n\n1. first\n\n2. loose\n\n> quoted\n>\n> twice\n\n```\ncode\n```\n\nAfter'
        }
      />,
    )
    const root = container.querySelector('.motet-markdown')!

    // The probe has to see the shapes that used to carry the newlines.
    expect(root.querySelector('li > ul')).not.toBeNull()
    expect(root.querySelector('li > p')).not.toBeNull()
    expect(root.querySelectorAll('blockquote > p')).toHaveLength(2)
    expect(blankLines(root)).toEqual([])
  })

  it('keeps soft breaks inside a paragraph and draws hard breaks once', () => {
    const { container } = render(
      <Markdown text={'line one\nline two\n\n**a**\n**b**\n\nhard  \nbreak'} />,
    )
    const [plain, strong, hard] = Array.from(container.querySelectorAll('p'))

    expect(plain!.textContent).toBe('line one\nline two')
    expect(strong!.innerHTML).toBe('<strong>a</strong>\n<strong>b</strong>')
    expect(hard!.innerHTML).toBe('hard<br>break')
  })

  it('keeps the same CodeBlock while text streams in', () => {
    // No info string on the fence: the language falls back to `text`.
    const text = 'Here:\n\n```\nplain\n```'
    const { container, rerender } = render(<Markdown text={text} />)
    const region = container.querySelector('[role="region"]')

    expect(screen.getByText('text')).toBeInTheDocument()
    rerender(<Markdown text={`${text}\n\nmore`} />)
    expect(container.querySelector('[role="region"]')).toBe(region)
    rerender(<Markdown text={`${text}\n\nmore`} />)
    expect(container.querySelector('[role="region"]')).toBe(region)
  })

  it('re-parses only when the text changes', () => {
    const { rerender } = render(<Markdown text="one" />)
    const after = parses.count

    rerender(<Markdown text="one" />)
    expect(parses.count).toBe(after)
    rerender(<Markdown text="two" />)
    expect(parses.count).toBe(after + 1)
  })

  it('keeps language tags with symbols', () => {
    render(<Markdown text={'```c++\nint a;\n```'} />)

    expect(screen.getByText('c++')).toBeInTheDocument()
  })

  it('renders no remote images', () => {
    const { container } = render(
      <Markdown
        text={'Look: ![chart](https://attacker.example/p.png?q=SECRET)\n\n[![badge](https://attacker.example/b.png)](https://example.com)'}
      />,
    )

    expect(container.querySelector('img')).toBeNull()
    expect(container.innerHTML).not.toContain('attacker.example')
    expect(container).not.toHaveTextContent('chart')
    expect(container).toHaveTextContent('Look:')
  })
})
