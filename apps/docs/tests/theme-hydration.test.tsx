import { act, screen } from '@testing-library/react'
import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatDemoView } from '@/components/home/chat-demo'
import { useSimulatedTurn } from '@/lib/demo'

/** The provider settings the site uses (see `components/provider.tsx`). */
function SiteTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      {children}
    </ThemeProvider>
  )
}

function Demo() {
  const turn = useSimulatedTurn({ auto: false })
  return (
    <SiteTheme>
      <ChatDemoView turn={turn} lang="en" />
    </SiteTheme>
  )
}

let root: Root | undefined
let container: HTMLDivElement | undefined

beforeEach(() => {
  localStorage.clear()
  document.documentElement.className = ''
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = undefined
  container = undefined
  vi.restoreAllMocks()
})

/**
 * Static HTML is built without a reader, so it is always Obsidian. A returning
 * Paper reader then hydrates that HTML with `theme: light` in localStorage,
 * which next-themes reads during the hydration render itself.
 */
function hydrateForStoredTheme(stored: 'light' | 'dark') {
  const html = renderToString(<Demo />)
  localStorage.setItem('theme', stored)

  container = document.createElement('div')
  container.innerHTML = html
  document.body.appendChild(container)

  const errors: unknown[] = []
  vi.spyOn(console, 'error').mockImplementation((...args) => errors.push(args.join(' ')))
  act(() => {
    root = hydrateRoot(container!, <Demo />, {
      onRecoverableError: (error) => errors.push(error),
    })
  })
  return errors
}

describe('theme toggle hydration', () => {
  it('static HTML has Obsidian selected', () => {
    const div = document.createElement('div')
    div.innerHTML = renderToString(<Demo />)
    const checked = [...div.querySelectorAll('[role="radio"]')].map((el) => [
      el.textContent,
      el.getAttribute('aria-checked'),
    ])
    expect(checked).toEqual([
      ['Obsidian', 'true'],
      ['Paper', 'false'],
    ])
  })

  it('a returning Paper reader ends up with Paper selected, without hydration errors', () => {
    const errors = hydrateForStoredTheme('light')
    expect(screen.getByRole('radio', { name: /paper/i })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /obsidian/i })).toHaveAttribute('aria-checked', 'false')
    expect(container!.querySelector('.motet')).toHaveAttribute('data-mt-theme', 'paper')
    expect(errors).toEqual([])
  })

  it('an Obsidian reader keeps Obsidian selected, without hydration errors', () => {
    const errors = hydrateForStoredTheme('dark')
    expect(screen.getByRole('radio', { name: /obsidian/i })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /paper/i })).toHaveAttribute('aria-checked', 'false')
    expect(container!.querySelector('.motet')).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(errors).toEqual([])
  })
})
