import { act, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MotetSurface } from '@/components/motet-surface'
import { useMotetTheme } from '@/components/theme'
import { syncMotetTheme } from '@/lib/theme-sync'

/** The provider settings the site uses (see `components/provider.tsx`). */
function SiteTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      {children}
    </ThemeProvider>
  )
}

function Toggle() {
  const { theme, toggle } = useMotetTheme()
  return (
    <button type="button" onClick={toggle}>
      {theme}
    </button>
  )
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.className = ''
  document.documentElement.removeAttribute('data-mt-theme')
})

describe('MotetSurface', () => {
  it('is a .motet root in Obsidian by default', () => {
    render(
      <SiteTheme>
        <MotetSurface data-testid="surface" className="rounded-xl" />
      </SiteTheme>,
    )
    const surface = screen.getByTestId('surface')
    expect(surface).toHaveClass('motet', 'rounded-xl')
    expect(surface).toHaveAttribute('data-mt-theme', 'obsidian')
  })

  it('is Obsidian without a theme provider too', () => {
    render(<MotetSurface data-testid="surface" />)
    expect(screen.getByTestId('surface')).toHaveAttribute('data-mt-theme', 'obsidian')
  })

  it('follows the site theme, and toggling twice comes back to Obsidian', () => {
    render(
      <SiteTheme>
        <Toggle />
        <MotetSurface data-testid="surface" />
      </SiteTheme>,
    )
    const surface = screen.getByTestId('surface')
    const toggle = screen.getByRole('button')

    fireEvent.click(toggle)
    expect(surface).toHaveAttribute('data-mt-theme', 'paper')
    expect(toggle).toHaveTextContent('paper')
    expect(document.documentElement).toHaveClass('light')

    fireEvent.click(toggle)
    expect(surface).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(toggle).toHaveTextContent('obsidian')
    expect(document.documentElement).toHaveClass('dark')
    expect(surface).toHaveClass('motet')
  })

  it('marks surfaces that follow the site theme, and leaves pinned ones alone', () => {
    render(
      <SiteTheme>
        <Toggle />
        <MotetSurface data-testid="follows" />
        <MotetSurface data-testid="pinned" theme="paper" />
      </SiteTheme>,
    )
    expect(screen.getByTestId('follows')).toHaveAttribute('data-mt-follow')
    expect(screen.getByTestId('pinned')).not.toHaveAttribute('data-mt-follow')

    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByTestId('follows')).toHaveAttribute('data-mt-theme', 'paper')
    expect(screen.getByTestId('pinned')).toHaveAttribute('data-mt-theme', 'paper')

    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByTestId('follows')).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(screen.getByTestId('pinned')).toHaveAttribute('data-mt-theme', 'paper')
  })
})

describe('syncMotetTheme (the pre-paint script)', () => {
  let surface: HTMLDivElement
  let pinned: HTMLDivElement

  beforeEach(() => {
    surface = document.createElement('div')
    surface.setAttribute('data-mt-follow', '')
    surface.setAttribute('data-mt-theme', 'obsidian')
    pinned = document.createElement('div')
    pinned.setAttribute('data-mt-theme', 'obsidian')
    document.body.append(surface, pinned)
  })

  afterEach(() => {
    surface.remove()
    pinned.remove()
  })

  const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

  it('mirrors the light/dark class onto <html> and following surfaces', async () => {
    document.documentElement.classList.add('dark')
    syncMotetTheme(document)
    expect(document.documentElement).toHaveAttribute('data-mt-theme', 'obsidian')

    document.documentElement.classList.replace('dark', 'light')
    await flush()
    expect(document.documentElement).toHaveAttribute('data-mt-theme', 'paper')
    expect(surface).toHaveAttribute('data-mt-theme', 'paper')
    expect(pinned).toHaveAttribute('data-mt-theme', 'obsidian')

    document.documentElement.classList.replace('light', 'dark')
    await flush()
    expect(document.documentElement).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(surface).toHaveAttribute('data-mt-theme', 'obsidian')
  })

  it('is Obsidian when no theme class has been set yet', () => {
    syncMotetTheme(document)
    expect(document.documentElement).toHaveAttribute('data-mt-theme', 'obsidian')
  })
})
