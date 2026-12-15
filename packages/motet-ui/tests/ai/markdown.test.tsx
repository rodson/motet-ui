import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from '@/components/ai/markdown'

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

    const openFence = render(<Markdown text={'```ts\nconst a = 1'} />)
    expect(openFence.container).toBeTruthy()
    expect(openFence.container).toHaveTextContent('const a = 1')
  })
})
