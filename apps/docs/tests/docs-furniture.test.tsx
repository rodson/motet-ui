import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { FrameworkProvider } from 'fumadocs-core/framework'
import { I18nProvider } from 'fumadocs-ui/contexts/i18n'
import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InstallTabs } from '@/components/docs/install-tabs'
import { Preview } from '@/components/docs/preview'
import { PropsTable, type PropDoc } from '@/components/docs/props-table'
import { useMotetTheme } from '@/components/theme'

/** Spelled out, not imported: the rulings pin the exact command shapes. */
const NPM = 'pnpm add motet-ui'
const SHADCN = 'npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json'

/** The provider settings the site uses (see `components/provider.tsx`). */
function SiteTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      {children}
    </ThemeProvider>
  )
}

/** The zh locale as the docs layout provides it (Fumadocs' i18n context, which needs router hooks). */
function Zh({ children }: { children: ReactNode }) {
  return (
    <FrameworkProvider
      usePathname={() => '/zh/docs/'}
      useParams={() => ({ lang: 'zh' })}
      useRouter={() => ({ push: () => {}, refresh: () => {} })}
    >
      <I18nProvider locale="zh">{children}</I18nProvider>
    </FrameworkProvider>
  )
}

function SiteToggle() {
  const { theme, toggle } = useMotetTheme()
  return (
    <button type="button" onClick={toggle}>
      site: {theme}
    </button>
  )
}

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
const originalExecCommand = document.execCommand

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', { value, configurable: true })
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  document.documentElement.className = ''
})

afterEach(() => {
  if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard)
  else Reflect.deleteProperty(navigator, 'clipboard')
  document.execCommand = originalExecCommand
  vi.restoreAllMocks()
})

/** A copy button announces its result in its own live region, next to it. */
const statusOf = (button: HTMLElement) => within(button.parentElement!).getByRole('status')

describe('InstallTabs', () => {
  const panel = (name: 'npm' | 'shadcn') => {
    const tab = screen.getByRole('tab', { name })
    const id = tab.getAttribute('aria-controls')
    const el = id ? document.getElementById(id) : null
    if (!el) throw new Error(`no panel for the ${name} tab`)
    return el
  }

  it('renders the npm and the shadcn install command', () => {
    const { container } = render(<InstallTabs component="ChatMessage" />)

    expect(screen.getByRole('tab', { name: 'npm' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'shadcn' })).toBeInTheDocument()
    // Both panels are in the static HTML, not only the active one.
    expect(container.textContent).toContain(NPM)
    expect(container.textContent).toContain(SHADCN)
  })

  it('shows the import lines for each route', () => {
    render(<InstallTabs component="ChatMessage" />)

    expect(panel('npm').textContent).toContain("import { ChatMessage } from 'motet-ui'")
    expect(panel('npm').textContent).toContain("import 'motet-ui/styles.css'")
    expect(panel('shadcn').textContent).toContain(
      "import { ChatMessage } from '@/components/motet/chat-message'",
    )
  })

  it('uses the registry item name for the shadcn URL', () => {
    render(<InstallTabs component="MotetProvider" />)

    expect(panel('shadcn').textContent).toContain(
      'npx shadcn@latest add https://rodson.github.io/motet-ui/r/provider.json',
    )
    expect(panel('shadcn').textContent).toContain("from '@/components/motet/provider'")
  })

  // Both panels stay mounted; the inactive one carries `data-state=inactive`
  // for Fumadocs' CSS (jsdom has no stylesheet, so the a11y contract and the
  // state are what is asserted here).
  it('starts on npm and switches to shadcn', () => {
    render(<InstallTabs component="ChatMessage" />)
    expect(panel('npm')).toHaveAttribute('data-state', 'active')
    expect(panel('shadcn')).toHaveAttribute('data-state', 'inactive')
    const tab = screen.getByRole('tab', { name: 'shadcn' })
    expect(panel('shadcn')).toHaveAttribute('role', 'tabpanel')
    expect(panel('shadcn')).toHaveAttribute('aria-labelledby', tab.id)
    expect(panel('shadcn')).not.toHaveAttribute('hidden')
    expect(panel('shadcn').textContent).toContain(SHADCN)

    fireEvent.mouseDown(tab)

    expect(tab).toHaveAttribute('aria-selected', 'true')
    expect(panel('shadcn')).toHaveAttribute('data-state', 'active')
    expect(panel('npm')).toHaveAttribute('data-state', 'inactive')
  })

  it('copies the command with the Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    setClipboard({ writeText })
    render(<InstallTabs component="ChatMessage" />)

    const [copy] = within(panel('npm')).getAllByRole('button', { name: 'Copy' })
    await act(async () => {
      fireEvent.click(copy)
    })

    expect(writeText).toHaveBeenCalledWith(NPM)
    expect(statusOf(copy)).toHaveTextContent('Copied')
  })

  it('copies the shadcn command from its own tab', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    setClipboard({ writeText })
    render(<InstallTabs component="ChatMessage" />)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'shadcn' }))

    const [copy] = within(panel('shadcn')).getAllByRole('button', { name: 'Copy' })
    await act(async () => {
      fireEvent.click(copy)
    })

    expect(writeText).toHaveBeenCalledWith(SHADCN)
  })

  it('falls back to a selected textarea and execCommand without navigator.clipboard', async () => {
    setClipboard(undefined)
    const copied: string[] = []
    const execCommand = vi.fn((command: string) => {
      const active = document.activeElement
      if (command === 'copy' && active instanceof HTMLTextAreaElement) {
        copied.push(active.value.slice(active.selectionStart, active.selectionEnd))
      }
      return true
    })
    document.execCommand = execCommand
    render(<InstallTabs component="ChatMessage" />)

    const [copy] = within(panel('npm')).getAllByRole('button', { name: 'Copy' })
    await act(async () => {
      fireEvent.click(copy)
    })

    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(copied).toEqual([NPM])
    expect(document.querySelector('textarea')).toBeNull()
    expect(statusOf(copy)).toHaveTextContent('Copied')
  })

  it('falls back when the Clipboard API rejects', async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('denied')) })
    const execCommand = vi.fn(() => true)
    document.execCommand = execCommand
    render(<InstallTabs component="ChatMessage" />)

    const [copy] = within(panel('npm')).getAllByRole('button', { name: 'Copy' })
    await act(async () => {
      fireEvent.click(copy)
    })

    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(statusOf(copy)).toHaveTextContent('Copied')
  })

  it('says so when neither copy path works', async () => {
    setClipboard(undefined)
    document.execCommand = vi.fn(() => false)
    render(<InstallTabs component="ChatMessage" />)

    const [copy] = within(panel('npm')).getAllByRole('button', { name: 'Copy' })
    await act(async () => {
      fireEvent.click(copy)
    })

    expect(statusOf(copy)).toHaveTextContent('Copy failed')
  })

  // next/link adds the trailing slash (and basePath) from next.config in the
  // app; the bare test render leaves it out.
  const REQUIREMENTS = (lang: string) => new RegExp(`^/${lang}/docs/getting-started/?#requirements$`)

  it('links both routes to the requirements in getting started', () => {
    render(<InstallTabs component="ChatMessage" />)

    for (const name of ['npm', 'shadcn'] as const) {
      const link = within(panel(name)).getByRole('link')
      expect(link.getAttribute('href')).toMatch(REQUIREMENTS('en'))
    }
  })

  it('is localized under the zh locale', () => {
    render(
      <Zh>
        <InstallTabs component="ChatMessage" />
      </Zh>,
    )

    expect(within(panel('npm')).getAllByRole('button', { name: '复制' }).length).toBeGreaterThan(0)
    expect(within(panel('npm')).getByRole('link').getAttribute('href')).toMatch(REQUIREMENTS('zh'))
    // Commands and code stay in Latin script.
    expect(panel('npm').textContent).toContain(NPM)
  })

  it('fails loudly for a component that has no page in the manifest', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<InstallTabs component="ChatMesage" />)).toThrow(/unknown component "ChatMesage"/)
  })
})

describe('Preview', () => {
  const frameOf = (el: HTMLElement) => {
    const frame = el.closest<HTMLElement>('.motet')
    if (!frame) throw new Error('not inside a .motet frame')
    return frame
  }

  it('renders its children inside a .motet frame', () => {
    render(
      <Preview>
        <button type="button">Inside</button>
      </Preview>,
    )
    const frame = frameOf(screen.getByRole('button', { name: 'Inside' }))
    expect(frame).toHaveAttribute('data-mt-theme', 'obsidian')
  })

  it('keeps its own chrome outside the frame', () => {
    render(
      <Preview>
        <span>child</span>
      </Preview>,
    )
    expect(screen.getByRole('group', { name: 'Preview theme' }).closest('.motet')).toBeNull()
  })

  it("switches the frame's data-mt-theme with its toggle", () => {
    render(
      <SiteTheme>
        <Preview>
          <span>child</span>
        </Preview>
      </SiteTheme>,
    )
    const frame = frameOf(screen.getByText('child'))
    const paper = screen.getByRole('button', { name: 'Paper' })
    const obsidian = screen.getByRole('button', { name: 'Obsidian' })
    expect(obsidian).toHaveAttribute('aria-pressed', 'true')
    expect(paper).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(paper)
    expect(frame).toHaveAttribute('data-mt-theme', 'paper')
    expect(paper).toHaveAttribute('aria-pressed', 'true')
    expect(obsidian).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(obsidian)
    expect(frame).toHaveAttribute('data-mt-theme', 'obsidian')
    // The site theme is untouched: the toggle is per preview.
    expect(document.documentElement).not.toHaveClass('light')
  })

  it('follows the site theme until a preview pins its own', () => {
    render(
      <SiteTheme>
        <SiteToggle />
        <Preview>
          <span>first</span>
        </Preview>
        <Preview>
          <span>second</span>
        </Preview>
      </SiteTheme>,
    )
    const first = frameOf(screen.getByText('first'))
    const second = frameOf(screen.getByText('second'))

    fireEvent.click(screen.getByRole('button', { name: /^site:/ }))
    expect(first).toHaveAttribute('data-mt-theme', 'paper')
    expect(second).toHaveAttribute('data-mt-theme', 'paper')

    const [firstObsidian] = screen.getAllByRole('button', { name: 'Obsidian' })
    fireEvent.click(firstObsidian)
    expect(first).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(second).toHaveAttribute('data-mt-theme', 'paper')

    fireEvent.click(screen.getByRole('button', { name: /^site:/ }))
    expect(first).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(second).toHaveAttribute('data-mt-theme', 'obsidian')
  })

  it('can be pinned to a theme from the page', () => {
    render(
      <SiteTheme>
        <Preview theme="paper">
          <span>pinned</span>
        </Preview>
      </SiteTheme>,
    )
    const frame = frameOf(screen.getByText('pinned'))
    expect(frame).toHaveAttribute('data-mt-theme', 'paper')
    expect(frame).not.toHaveAttribute('data-mt-follow')
    expect(screen.getByRole('button', { name: 'Paper' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('lays children out in the themed frame; className only adjusts the layout', () => {
    render(
      <Preview className="flex-col items-stretch">
        <span>child</span>
      </Preview>,
    )
    const stage = screen.getByText('child').parentElement!
    expect(stage).toHaveClass('flex-col', 'items-stretch')
    const frame = frameOf(stage)
    expect(frame).toHaveAttribute('data-mt-theme', 'obsidian')
    expect(frame).toHaveAttribute('data-mt-follow', '')
    expect(stage).not.toHaveAttribute('data-mt-theme')
    expect(screen.getByRole('group', { name: 'Preview theme' }).closest('.motet')).toBeNull()
  })

  it('shows a title in its header when given one', () => {
    render(
      <Preview title="Variants">
        <span>child</span>
      </Preview>,
    )
    expect(screen.getByText('Variants').closest('.motet')).toBeNull()
  })
})

describe('PropsTable', () => {
  const props: PropDoc[] = [
    { name: 'id', type: 'string', required: true, description: 'Stable message id.' },
    {
      name: 'streaming',
      type: 'boolean',
      default: 'false',
      description: 'Appends a cursor and holds back `actions`.',
    },
    { name: 'role', type: "'user' | 'assistant'", required: true, description: 'Who wrote it.' },
  ]

  const row = (name: string) => {
    const code = screen.getAllByText((_, el) => el?.tagName === 'CODE' && el.textContent?.replace(/\?$/, '') === name)
    const trigger = code[0]?.closest('button')
    if (!trigger) throw new Error(`no row for ${name}`)
    return trigger
  }

  it('lists every prop with its type', () => {
    render(<PropsTable props={props} />)
    expect(within(row('id')).getByText('string')).toBeInTheDocument()
    expect(within(row('streaming')).getByText('boolean')).toBeInTheDocument()
    expect(within(row('role')).getByText("'user' | 'assistant'")).toBeInTheDocument()
  })

  it('marks required props on the type cell, and only those', () => {
    render(<PropsTable props={props} />)

    for (const name of ['id', 'role']) {
      const type = within(row(name)).getByText((_, el) => el?.getAttribute('data-slot') === 'type')
      expect(within(type).getByText('required')).toBeInTheDocument()
    }
    const optional = within(row('streaming')).getByText((_, el) => el?.getAttribute('data-slot') === 'type')
    expect(within(optional).queryByText('required')).toBeNull()
    expect(screen.getAllByText('required')).toHaveLength(2)
  })

  it('shows the description and default when a row is opened', () => {
    render(<PropsTable props={props} />)
    fireEvent.click(row('streaming'))

    expect(screen.getByText(/Appends a cursor and holds back/)).toBeInTheDocument()
    expect(screen.getByText('actions').tagName).toBe('CODE')
    expect(screen.getByText('false').tagName).toBe('CODE')
  })

  it('localizes the required marker', () => {
    render(
      <Zh>
        <PropsTable props={props} />
      </Zh>,
    )
    expect(screen.getAllByText('必填')).toHaveLength(2)
  })
})
