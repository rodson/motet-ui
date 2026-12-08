import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import {
  InlineCitation,
  SourceCitations,
  getCitationDomain,
  type CitationSource,
} from '@/components/ai/source-citations'

const sources: CitationSource[] = [
  { id: '1', title: 'One', url: 'https://www.example.com/a', snippet: 'First snippet' },
  { id: '2', title: 'Two', url: 'https://docs.test.dev/b', domain: 'custom.dev' },
  { id: '3', title: 'Three', url: 'not a url' },
]

describe('getCitationDomain', () => {
  it('derives, strips www, and falls back without throwing', () => {
    expect(getCitationDomain(sources[0]!)).toBe('example.com')
    expect(getCitationDomain(sources[1]!)).toBe('custom.dev')
    expect(getCitationDomain(sources[2]!)).toBe('not a url')
  })
})

describe('SourceCitations', () => {
  it('renders safe external links when expanded', () => {
    render(<SourceCitations sources={sources} defaultExpanded />)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(3)
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noreferrer noopener')
    }
    expect(links[0]).toHaveAttribute('href', 'https://www.example.com/a')
    expect(screen.getByText('First snippet')).toBeInTheDocument()
  })

  it('toggles and exposes aria-expanded', async () => {
    const user = userEvent.setup()
    render(<SourceCitations sources={sources} />)
    const toggle = screen.getByRole('button', { name: /3 sources/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('link')).toHaveLength(3)
  })

  it('uses singular for one source and survives SSR', () => {
    render(<SourceCitations sources={[sources[0]!]} />)
    expect(screen.getByRole('button', { name: /1 source$/ })).toBeInTheDocument()
    expect(() => renderToString(<SourceCitations sources={sources} defaultExpanded />)).not.toThrow()
  })

  it('has no a11y violations', async () => {
    const { container } = render(<SourceCitations sources={sources} defaultExpanded />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('InlineCitation', () => {
  it('renders the index and fires onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<InlineCitation index={2} onClick={onClick} />)
    await user.click(screen.getByRole('button', { name: 'Source 2' }))
    expect(onClick).toHaveBeenCalled()
    expect(screen.getByText('2')).toBeInTheDocument()
  })
})
