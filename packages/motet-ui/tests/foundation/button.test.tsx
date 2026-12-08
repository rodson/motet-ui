import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/foundation/button'

describe('Button', () => {
  it('renders children with type="button" by default', () => {
    render(<Button>Save</Button>)
    const btn = screen.getByRole('button', { name: 'Save' })
    expect(btn).toHaveAttribute('type', 'button')
  })

  it('merges className and forwards ref', () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Button ref={ref} className="custom-x">
        Go
      </Button>,
    )
    expect(ref.current).toBe(screen.getByRole('button'))
    expect(ref.current?.classList.contains('custom-x')).toBe(true)
  })

  it('lets className override conflicting utilities', () => {
    render(<Button className="h-12">Go</Button>)
    const cls = screen.getByRole('button').className
    expect(cls).toContain('h-12')
    expect(cls).not.toContain('h-9')
  })

  it('sets aria-busy and disables while loading', async () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Wait
      </Button>,
    )
    const btn = screen.getByRole('button')
    expect(btn).toHaveAttribute('aria-busy', 'true')
    expect(btn).toBeDisabled()
    await userEvent.click(btn)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('has no aria-busy when not loading', () => {
    render(<Button>Idle</Button>)
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy')
  })

  it('renders shortcut as a <kbd>', () => {
    render(<Button shortcut="⌘K">Search</Button>)
    const kbd = screen.getByText('⌘K')
    expect(kbd.tagName).toBe('KBD')
  })

  it('renders left and right icons', () => {
    render(
      <Button leftIcon={<i data-testid="l" />} rightIcon={<i data-testid="r" />}>
        X
      </Button>,
    )
    expect(screen.getByTestId('l')).toBeInTheDocument()
    expect(screen.getByTestId('r')).toBeInTheDocument()
  })

  it('applies variant styles inside a .motet root', () => {
    const { container } = render(
      <div className="motet">
        <Button pill variant="outline" size="icon" aria-label="more">
          +
        </Button>
      </div>,
    )
    const btn = container.querySelector('button')!
    expect(btn.className).toContain('rounded-full')
    expect(getComputedStyle(btn).display).toBe('inline-flex')
  })

  it('has no a11y violations', async () => {
    const { container } = render(<Button>Accessible</Button>)
    expect(await axe(container)).toHaveNoViolations()
  })
})
