import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_STARTERS,
  PromptStarterGrid,
  type PromptStarter,
} from '@/components/ai/prompt-starter-grid'

const starters: PromptStarter[] = [
  { id: 'a', title: 'Alpha', prompt: 'Do alpha things', tag: 'One', icon: 'code' },
  { id: 'b', title: 'Beta', prompt: 'Do beta things' },
]

describe('PromptStarterGrid', () => {
  it('calls onSelect with the starter', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<PromptStarterGrid starters={starters} onSelect={onSelect} />)
    await user.click(screen.getByRole('button', { name: /Beta/ }))
    expect(onSelect).toHaveBeenCalledWith(starters[1])
  })

  it('renders the optional tag only when present', () => {
    render(<PromptStarterGrid starters={starters} onSelect={() => {}} />)
    expect(screen.getByText('One')).toBeInTheDocument()
  })

  it('renders pills with titles only', () => {
    render(<PromptStarterGrid starters={starters} onSelect={() => {}} variant="pills" />)
    expect(screen.getByRole('button', { name: 'Alpha' })).toBeInTheDocument()
    expect(screen.queryByText('Do alpha things')).toBeNull()
  })

  it('defaults to neutral example starters', () => {
    render(<PromptStarterGrid onSelect={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(DEFAULT_STARTERS.length)
    const text = JSON.stringify(DEFAULT_STARTERS)
    expect(text).not.toMatch(/aether|grok|openai|chatgpt|claude|gemini|inspired/i)
  })

  it('merges className and rest props on the root', () => {
    const { container } = render(
      <PromptStarterGrid starters={starters} onSelect={() => {}} className="extra" data-x="1" />,
    )
    expect(container.firstElementChild).toHaveClass('extra')
    expect(container.firstElementChild).toHaveAttribute('data-x', '1')
  })

  it('has no a11y violations', async () => {
    const { container } = render(<PromptStarterGrid starters={starters} onSelect={() => {}} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
