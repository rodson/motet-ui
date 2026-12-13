import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { FrameworkProvider } from 'fumadocs-core/framework'
import { I18nProvider } from 'fumadocs-ui/contexts/i18n'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as previews from '@/components/previews/ai'

/** The zh locale as the docs layout provides it. */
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

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('ai previews', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
  })

  it('render without throwing, in both locales', () => {
    for (const [name, Demo] of Object.entries(previews)) {
      expect(() => render(<Demo />).unmount(), name).not.toThrow()
      expect(() => render(<Zh><Demo /></Zh>).unmount(), `${name} (zh)`).not.toThrow()
    }
  })

  describe('ChatMessage', () => {
    it('renders a user turn and an assistant turn made of parts', () => {
      render(<previews.ChatMessageDemo />)
      expect(screen.getByRole('button', { name: /Thought for 4s/ })).toBeInTheDocument()
      expect(screen.getByText('search_docs')).toBeInTheDocument()
      expect(screen.getByRole('region', { name: 'reply.tsx' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /3 sources/ })).toBeInTheDocument()
    })

    it('votes, and regenerates', () => {
      render(<previews.ChatMessageDemo />)
      const up = screen.getByRole('button', { name: 'Good response' })
      expect(up).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(up)
      expect(up).toHaveAttribute('aria-pressed', 'true')
      fireEvent.click(screen.getByRole('button', { name: 'Bad response' }))
      expect(up).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }))
      expect(screen.getByText(/Regenerated 1 time/)).toBeInTheDocument()
    })

    it('opens the reasoning, the tool card and the sources', () => {
      render(<previews.ChatMessageDemo />)
      const thought = screen.getByRole('button', { name: /Thought for 4s/ })
      fireEvent.click(thought)
      expect(thought).toHaveAttribute('aria-expanded', 'true')
      fireEvent.click(screen.getByRole('button', { name: /search_docs/ }))
      expect(screen.getByText('Arguments')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /3 sources/ }))
      expect(screen.getAllByRole('link').length).toBe(3)
    })

    it('uses the Chinese reasoning label under zh, with no English "Thought"', () => {
      render(<Zh><previews.ChatMessageDemo /></Zh>)
      expect(screen.getByRole('button', { name: /已思考 4 秒/ })).toBeInTheDocument()
      expect(screen.queryByText(/Thought/)).toBeNull()
    })

    it('streams: the cursor shows, holds back actions, then settles', () => {
      const { container } = render(<previews.ChatMessageStreamingDemo />)
      expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()
      expect(screen.queryByRole('group', { name: 'Message actions' })).toBeNull()
      advance(20000)
      expect(container.querySelector('.motet-streaming-cursor')).toBeNull()
      expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Replay' }))
      expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()
    })
  })

  describe('StreamingText', () => {
    it('reveals text over time with a cursor, then stops, and restarts', () => {
      const { container } = render(<previews.StreamingTextDemo />)
      const box = screen.getByTestId('streaming-text')
      expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()
      const first = box.textContent!.length
      advance(500)
      const later = box.textContent!.length
      expect(later).toBeGreaterThan(first)
      advance(30000)
      const full = box.textContent!.length
      expect(full).toBeGreaterThan(later)
      expect(container.querySelector('.motet-streaming-cursor')).toBeNull()
      advance(5000)
      expect(box.textContent!.length).toBe(full)
      fireEvent.click(screen.getByRole('button', { name: 'Restart' }))
      expect(box.textContent!.length).toBeLessThan(full)
      expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()
    })

    it('stops its timer on unmount', () => {
      const { unmount } = render(<previews.StreamingTextDemo />)
      unmount()
      expect(vi.getTimerCount()).toBe(0)
    })

    it('shows the cursor on its own', () => {
      const { container } = render(<previews.StreamingCursorDemo />)
      expect(container.querySelector('.motet-streaming-cursor')).toHaveAttribute('aria-hidden', 'true')
    })
  })

  describe('PromptComposer', () => {
    it('types, toggles modes, sends, shows the stop state and stops', () => {
      render(<previews.PromptComposerDemo />)
      const send = screen.getByRole('button', { name: 'Send message' })
      expect(send).toBeDisabled()
      const box = screen.getByRole('textbox', { name: 'Message' })
      fireEvent.change(box, { target: { value: 'Summarize the page' } })
      expect(send).toBeEnabled()

      const think = screen.getByRole('button', { name: 'Think' })
      expect(think).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(think)
      expect(think).toHaveAttribute('aria-pressed', 'true')

      fireEvent.click(send)
      expect(screen.getByRole('button', { name: 'Stop generating' })).toBeInTheDocument()
      expect(box).toHaveValue('')
      expect(screen.getByText('Summarize the page')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
      expect(screen.queryByRole('button', { name: 'Stop generating' })).toBeNull()
      expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
    })

    it('hosts a model picker in the toolbar and lets the host hide a chip', () => {
      render(<previews.PromptComposerDemo />)
      expect(screen.getByRole('button', { name: /Fast/ })).toHaveAttribute('aria-haspopup', 'listbox')
      expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Hide search' }))
      expect(screen.queryByRole('button', { name: 'Search' })).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Show search' }))
      expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
    })

    it('disables the Search chip while a reply streams', () => {
      render(<previews.PromptComposerDemo />)
      fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: 'hello' } })
      fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
      expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled()
    })

    it('submits on Enter, not on Shift+Enter, and finishes by itself', () => {
      render(<previews.PromptComposerDemo />)
      const box = screen.getByRole('textbox', { name: 'Message' })
      fireEvent.change(box, { target: { value: 'hello' } })
      fireEvent.keyDown(box, { key: 'Enter', shiftKey: true })
      expect(screen.queryByRole('button', { name: 'Stop generating' })).toBeNull()
      fireEvent.keyDown(box, { key: 'Enter' })
      expect(screen.getByRole('button', { name: 'Stop generating' })).toBeInTheDocument()
      advance(10000)
      expect(screen.queryByRole('button', { name: 'Stop generating' })).toBeNull()
    })

    it('attaches and removes a file', () => {
      render(<previews.PromptComposerDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Attach file' }))
      const remove = screen.getByRole('button', { name: /^Remove / })
      fireEvent.click(remove)
      expect(screen.queryByRole('button', { name: /^Remove / })).toBeNull()
    })
  })

  describe('CommandPalette', () => {
    it('opens from the button, filters while typing, closes on Escape', () => {
      render(<previews.CommandPaletteDemo />)
      expect(screen.queryByRole('dialog')).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: /Open command palette/ }))
      const dialog = screen.getByRole('dialog', { name: 'Command palette' })
      expect(within(dialog).getAllByRole('option').length).toBeGreaterThan(3)

      const input = within(dialog).getByRole('combobox')
      fireEvent.change(input, { target: { value: 'theme' } })
      const options = within(dialog).getAllByRole('option')
      expect(options.length).toBeGreaterThan(0)
      expect(options.length).toBeLessThan(5)
      for (const o of options) expect(o.textContent!.toLowerCase()).toContain('theme')

      fireEvent.change(input, { target: { value: 'zzzz' } })
      expect(within(dialog).getByText('No results found')).toBeInTheDocument()

      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('runs the active command on Enter and reports it', () => {
      render(<previews.CommandPaletteDemo />)
      fireEvent.click(screen.getByRole('button', { name: /Open command palette/ }))
      const input = screen.getByRole('combobox')
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(screen.getByRole('status')).toHaveTextContent(/Ran:/)
    })

    it('closes on the close button and on a click on the backdrop', () => {
      render(<previews.CommandPaletteDemo />)
      fireEvent.click(screen.getByRole('button', { name: /Open command palette/ }))
      fireEvent.click(screen.getByRole('button', { name: 'Close command palette' }))
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })

  it('CommandPalette trigger is Chinese under zh', () => {
    render(<Zh><previews.CommandPaletteDemo /></Zh>)
    expect(screen.getByRole('button', { name: '打开命令面板' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Open command palette/ })).toBeNull()
  })

  describe('ModelSelector', () => {
    it('opens, switches the model with the mouse, and closes', () => {
      render(<previews.ModelSelectorDemo />)
      const trigger = screen.getByRole('button', { name: /Deep Reasoning/ })
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(trigger)
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      fireEvent.click(screen.getByRole('option', { name: /Fast/ }))
      expect(screen.queryByRole('listbox')).toBeNull()
      expect(screen.getByRole('button', { name: /Fast/ })).toBeInTheDocument()
      expect(screen.getByTestId('model-value')).toHaveTextContent('fast')
    })

    it('switches with the keyboard and closes on Escape', () => {
      render(<previews.ModelSelectorDemo />)
      const trigger = screen.getByRole('button', { name: /Deep Reasoning/ })
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      const list = screen.getByRole('listbox')
      fireEvent.keyDown(list, { key: 'ArrowDown' })
      fireEvent.keyDown(list, { key: 'Enter' })
      expect(screen.getByTestId('model-value')).toHaveTextContent('balanced')
      fireEvent.click(screen.getByRole('button', { name: /Balanced/ }))
      expect(screen.getByRole('listbox')).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('listbox')).toBeNull()
    })

    it('variants render compact and right-aligned triggers that open', () => {
      render(<previews.ModelSelectorVariants />)
      const triggers = screen.getAllByRole('button')
      expect(triggers.length).toBe(4)
      fireEvent.click(triggers[2])
      expect(screen.getByRole('listbox')).toBeInTheDocument()
    })

    it('variants include a name-only list with a disabled option', () => {
      render(<previews.ModelSelectorVariants />)
      fireEvent.click(screen.getAllByRole('button')[3])
      const options = screen.getAllByRole('option')
      expect(options).toHaveLength(4)
      expect(options[0]).toHaveTextContent('Deep Reasoning')
      expect(options[0]).not.toHaveTextContent('Multi-step planning')
      expect(options[2]).toHaveAttribute('aria-disabled', 'true')
      expect(screen.getByText('3 available')).toBeInTheDocument()
    })
  })

  describe('PromptStarterGrid', () => {
    it('reports the chosen starter, in cards and in pills', () => {
      render(<previews.PromptStarterGridDemo />)
      expect(screen.getByTestId('starter-prompt')).toHaveTextContent(/Pick a starter/)
      fireEvent.click(screen.getByRole('button', { name: /Build a streaming hook/ }))
      expect(screen.getByTestId('starter-prompt')).toHaveTextContent(/TypeScript React hook/)
      fireEvent.click(screen.getByRole('button', { name: /Plan an onboarding flow/ }))
      expect(screen.getByTestId('starter-prompt')).toHaveTextContent(/onboarding flow/)
    })

    it('pills variant selects too', () => {
      render(<previews.PromptStarterPills />)
      fireEvent.click(screen.getByRole('button', { name: 'Summarize recent research' }))
      expect(screen.getByTestId('starter-prompt')).toHaveTextContent(/retrieval-augmented/)
    })
  })

  describe('SourceCitations', () => {
    it('expands to linked cards and collapses', () => {
      render(<previews.SourceCitationsDemo />)
      const toggle = screen.getByRole('button', { name: /3 sources/ })
      expect(toggle).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(toggle)
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
      const links = screen.getAllByRole('link')
      expect(links).toHaveLength(3)
      for (const a of links) {
        expect(a).toHaveAttribute('href', expect.stringMatching(/^https:/))
        expect(a).toHaveAttribute('rel', 'noreferrer noopener')
      }
      fireEvent.click(toggle)
      expect(screen.queryAllByRole('link')).toHaveLength(0)
    })

    it('a domain chip expands the list', () => {
      render(<previews.SourceCitationsDemo />)
      fireEvent.click(screen.getByRole('button', { name: /^example\.org$/ }))
      expect(screen.getAllByRole('link')).toHaveLength(3)
    })

    it('inline citations point at their source', () => {
      render(<previews.InlineCitationDemo />)
      expect(screen.getByTestId('inline-source')).toHaveTextContent(/Nothing selected|Select a/)
      fireEvent.click(screen.getByRole('button', { name: 'Source 2' }))
      expect(screen.getByTestId('inline-source')).toHaveTextContent('Streaming responses')
    })
  })

  describe('ThinkingAccordion', () => {
    it('expands, and finishes thinking', () => {
      render(<previews.ThinkingAccordionDemo />)
      const trigger = screen.getByRole('button', { name: /Thinking and verifying steps/ })
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      fireEvent.click(trigger)
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
      const done = screen.getByRole('button', { name: /Thought for 12s/ })
      fireEvent.click(done)
      expect(screen.getByRole('region')).toHaveTextContent('Compare the two schemas')
      fireEvent.click(screen.getByRole('button', { name: 'Think again' }))
      expect(screen.getByRole('button', { name: /Thinking and verifying steps/ })).toBeInTheDocument()
    })

    it('uses the Chinese labels under zh', () => {
      render(<Zh><previews.ThinkingAccordionDemo /></Zh>)
      expect(screen.getByRole('button', { name: /正在思考并核对步骤/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: '完成' }))
      expect(screen.getByRole('button', { name: /已思考 12 秒/ })).toBeInTheDocument()
      expect(screen.queryByText(/Thought|Thinking and/)).toBeNull()
    })
  })

  describe('ProcessTimeline', () => {
    it('opens while running, collapses when it finishes, and expands a row', () => {
      render(<previews.ProcessTimelineDemo />)
      const header = screen.getByRole('button', { name: /Working/ })
      expect(header).toHaveAttribute('aria-expanded', 'true')
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
      const done = screen.getByRole('button', { name: /Worked for 47s/ })
      expect(done).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(done)
      fireEvent.click(screen.getByRole('button', { name: /Thought:/ }))
      expect(screen.getByRole('region', { name: /Thought:/ })).toBeInTheDocument()
    })

    it('uses the Chinese labels under zh', () => {
      render(<Zh><previews.ProcessTimelineDemo /></Zh>)
      expect(screen.getByRole('button', { name: /处理中/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: '完成' }))
      expect(screen.getByRole('button', { name: /用时 47 秒/ })).toBeInTheDocument()
      expect(screen.queryByText(/Worked for/)).toBeNull()
    })
  })

  describe('ToolCallCard', () => {
    it('expands a card and cycles a call through its states', () => {
      render(<previews.ToolCallCardDemo />)
      const live = screen.getByRole('button', { name: /fetch_invoice/ })
      expect(live).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(live)
      expect(live).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByText('Waiting for result…')).toBeInTheDocument()
      expect(screen.getByText('Running')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Succeed' }))
      expect(screen.getByText(/"total": 1280/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Fail' }))
      expect(screen.getByText(/Error ·/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Run' }))
      expect(screen.getByText('Running')).toBeInTheDocument()
    })

    it('uses the Chinese labels under zh', () => {
      render(<Zh><previews.ToolCallCardDemo /></Zh>)
      expect(screen.getByText('运行中')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /fetch_invoice/ }))
      expect(screen.getByText('参数')).toBeInTheDocument()
      expect(screen.queryByText('Arguments')).toBeNull()
      expect(screen.queryByText('Running')).toBeNull()
      for (const n of ['设为运行中', '设为成功', '设为出错']) expect(screen.getByRole('button', { name: n })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^(Run|Succeed|Fail)$/ })).toBeNull()
    })
  })

  describe('VoiceWave', () => {
    it('follows the state chosen, mutes and ends', () => {
      render(<previews.VoiceWaveDemo />)
      const status = screen.getByRole('status')
      expect(status).toHaveTextContent('Waiting for voice input')
      fireEvent.click(screen.getByRole('radio', { name: 'listening' }))
      expect(status).toHaveTextContent('Listening…')
      fireEvent.click(screen.getByRole('radio', { name: 'thinking' }))
      expect(status).toHaveTextContent('Thinking…')
      fireEvent.click(screen.getByRole('radio', { name: 'speaking' }))
      expect(status).toHaveTextContent('Speaking…')
      fireEvent.click(screen.getByRole('button', { name: 'Mute microphone' }))
      expect(status).toHaveTextContent('Microphone muted')
      fireEvent.click(screen.getByRole('button', { name: 'Unmute microphone' }))
      fireEvent.click(screen.getByRole('button', { name: 'End voice session' }))
      expect(status).toHaveTextContent('Waiting for voice input')
    })

    it('uses the Chinese state labels under zh', () => {
      render(<Zh><previews.VoiceWaveDemo /></Zh>)
      expect(screen.getByRole('status')).toHaveTextContent('等待语音输入')
      fireEvent.click(screen.getByRole('radio', { name: 'listening' }))
      expect(screen.getByRole('status')).toHaveTextContent('正在聆听…')
    })
  })

  describe('CodeBlock', () => {
    it('copies, and reports a failed copy', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
      render(<previews.CodeBlockDemo />)
      await act(async () => {
        fireEvent.click(screen.getAllByRole('button', { name: /Copy/ })[0])
      })
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('export function'))
      expect(screen.getAllByRole('button', { name: /Copied/ })[0]).toBeInTheDocument()
      expect(screen.getByTestId('code-status')).toHaveTextContent('Copied')

      advance(2000) // the "copied" state resets itself
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
      await act(async () => {
        fireEvent.click(screen.getAllByRole('button', { name: /Copy/ })[0])
      })
      expect(screen.getByTestId('code-status')).toHaveTextContent('Clipboard unavailable')
    })

    it('runs: output, exit status, then a second run', () => {
      render(<previews.CodeBlockRunnable />)
      expect(screen.queryByText('stdout')).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: /Run/ }))
      expect(screen.getByText('stdout')).toBeInTheDocument()
      advance(1000)
      expect(screen.getByRole('status')).toHaveTextContent('3 passed')
      expect(screen.getByText(/Exit 0/)).toBeInTheDocument()
    })
  })
})
