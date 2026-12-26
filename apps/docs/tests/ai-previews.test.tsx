import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FrameworkProvider } from 'fumadocs-core/framework'
import { I18nProvider } from 'fumadocs-ui/contexts/i18n'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as previews from '@/components/previews/ai'
import { IntroTurn } from '@/components/previews/guides'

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

  describe('IntroTurn', () => {
    it('IntroTurn shows plan, process, sources and text parts in both locales', () => {
      for (const zh of [false, true]) {
        const view = <IntroTurn />
        const { container } = render(zh ? <Zh>{view}</Zh> : view)
        const answer = container.querySelector('[data-message-id="intro-answer"]') as HTMLElement
        expect(container.querySelector('[data-message-id="intro-question"]')).not.toBeNull()
        expect(answer).not.toBeNull()
        expect(
          screen.getByText(
            zh ? '这周我们哪个 API 密钥的请求最多？' : 'Which of our API keys made the most requests this week?',
          ),
        ).toBeInTheDocument()

        const planLabel = zh ? '按请求数给密钥排序' : 'Rank keys by request count'
        const nestedLabel = zh ? '已搜索每周用量报告' : 'Searched the weekly usage report'
        const answerLabel = zh ? /是 production 密钥/ : /The production key/
        expect(within(answer).getByText(planLabel)).toBeInTheDocument()
        expect(answer.querySelector('[data-slot="plan-part"]')).not.toBeNull()

        // A finished turn keeps its timeline collapsed; opening it reveals the nested agent step.
        const header = within(answer).getByRole('button', { name: 'Worked for 1.6s' })
        expect(header).toHaveAttribute('aria-expanded', 'false')
        fireEvent.click(header)
        const agent = answer.querySelector('[data-mt-step-kind="agent"]')
        expect(agent).not.toBeNull()
        expect(agent!.querySelector('[data-mt-step-kind="search"]')).not.toBeNull()
        expect(within(answer).getByText(nestedLabel)).toBeInTheDocument()

        // The four parts render in order: plan, process, sources, text.
        const positions = [planLabel, 'Worked for 1.6s', '2 sources', zh ? '是 production 密钥' : 'The production key']
          .map((text) => (answer.textContent ?? '').indexOf(text))
        expect(positions.every((at, i) => at >= 0 && (i === 0 || at > positions[i - 1]))).toBe(true)

        const trigger = within(answer).getByRole('button', { name: '2 sources' })
        fireEvent.click(trigger)
        const panel = screen.getByRole('dialog', { name: 'Sources' })
        expect(within(panel).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
          'https://example.com/reports/weekly-usage',
          'https://example.com/docs/api-keys',
        ])
        expect(within(panel).getByText(zh ? '每周 API 用量' : 'Weekly API usage')).toBeInTheDocument()
        expect(within(answer).getByText(answerLabel)).toBeInTheDocument()
        // No host-supplied favicon: the preview loads nothing remote.
        expect(container.querySelector('img')).toBeNull()
        cleanup()
      }
    })
  })

  describe('ChatMessage', () => {
    it('renders a user turn and an assistant turn made of parts', () => {
      const { container } = render(<previews.ChatMessageDemo />)
      expect(screen.getByText(/How do I show a streamed reply/)).toBeInTheDocument()
      expect(container.querySelector('[data-mt-interjection-state="delivered"]')).toHaveTextContent(
        'check the docs tests',
      )
      expect(screen.getByText('Balanced')).toBeInTheDocument()
      expect(screen.getByText('10:42')).toBeInTheDocument()

      // The whole turn is one process part, running, so the timeline is open.
      expect(screen.getByRole('button', { name: /Working…/ })).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByText('Searched the docs: message parts')).toBeInTheDocument()

      // The answer follows as a text part, rendered through Markdown.
      expect(screen.getByText(/Pass the turn to ChatMessage as parts/)).toBeInTheDocument()
      // Not streaming, so the action bar is there.
      expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
    })

    it('opens an interactive sources popover', () => {
      render(<previews.ChatMessageSourcesDemo />)
      const trigger = screen.getByRole('button', { name: /4 sources/ })
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(trigger)
      const panel = screen.getByRole('dialog', { name: 'Sources' })
      const links = within(panel).getAllByRole('link')
      expect(links).toHaveLength(4)
      for (const link of links) {
        expect(link).toHaveAttribute('target', '_blank')
        expect(link).toHaveAttribute('rel', 'noreferrer noopener')
      }
    })

    it('closes the process part when the turn finishes, and reruns it', () => {
      render(<previews.ChatMessageDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Finish the turn' }))
      const done = screen.getByRole('button', { name: /Worked for 4s/ })
      expect(done).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByText('Searched the docs: message parts')).toBeNull()

      // Back to running: the header label follows the status, and the timeline
      // stays where the reader left it until they toggle it.
      fireEvent.click(screen.getByRole('button', { name: 'Run it again' }))
      const running = screen.getByRole('button', { name: /Working…/ })
      expect(running).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(running)
      expect(screen.getByText('Searched the docs: message parts')).toBeInTheDocument()
    })

    it('renders a step body through renderStepDetail', () => {
      render(<previews.ChatMessageDemo />)
      const step = screen.getByRole('button', { name: /Find the message component/ })
      expect(step).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(step)
      expect(step).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByRole('region', { name: /Find the message component/ })).toHaveTextContent(
        'typed parts instead of one string',
      )
    })

    it('copies the text part, not the process part', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
      render(<previews.ChatMessageDemo />)
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
      })
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Pass the turn to ChatMessage as parts'))
      expect(writeText.mock.calls[0][0]).not.toContain('Searched the docs')
      expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
    })

    it('uses the Chinese process labels under zh, with no English default', () => {
      render(<Zh><previews.ChatMessageDemo /></Zh>)
      expect(screen.getByRole('button', { name: /正在处理…/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: '完成这一轮' }))
      expect(screen.getByRole('button', { name: /用时 4 秒/ })).toBeInTheDocument()
      expect(screen.queryByText(/Working…|Worked for/)).toBeNull()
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

    it('hosts a host-owned toolbar and keeps the mode chips working', () => {
      render(<previews.PromptComposerDemo />)
      // The toolbar slot is a plain button group: no listbox, no popup.
      const group = screen.getByRole('group', { name: 'Model' })
      const fast = within(group).getByRole('button', { name: 'Fast' })
      const deep = within(group).getByRole('button', { name: 'Deep' })
      expect(fast).toHaveAttribute('aria-pressed', 'true')
      expect(deep).toHaveAttribute('aria-pressed', 'false')
      expect(fast).not.toHaveAttribute('aria-haspopup')
      fireEvent.click(deep)
      expect(deep).toHaveAttribute('aria-pressed', 'true')
      expect(fast).toHaveAttribute('aria-pressed', 'false')

      // The library's own chips sit beside it and toggle independently.
      const search = screen.getByRole('button', { name: 'Search' })
      expect(search).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(search)
      expect(search).toHaveAttribute('aria-pressed', 'true')
      expect(deep).toHaveAttribute('aria-pressed', 'true')
    })

    it('keeps the mode chips enabled while a reply streams', () => {
      render(<previews.PromptComposerDemo />)
      fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: 'hello' } })
      fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
      expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled()
      fireEvent.click(screen.getByRole('button', { name: 'Search' }))
      expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-pressed', 'true')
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

  })

  describe('PromptComposer declarative controls', () => {
    it('renders a disabled Search chip from disabledModes', () => {
      render(<previews.PromptComposerControlsDemo />)
      expect(screen.getByRole('button', { name: 'Think' })).toBeEnabled()
      fireEvent.click(screen.getByRole('button', { name: 'Disable search' }))
      expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled()
    })

    it('renders an extra mode chip from extraModes and toggles it', () => {
      render(<previews.PromptComposerControlsDemo />)
      const plan = screen.getByRole('button', { name: 'Plan mode' })
      expect(plan).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(plan)
      expect(plan).toHaveAttribute('aria-pressed', 'true')
    })

    it('renders a model selector from models', () => {
      render(<previews.PromptComposerControlsDemo />)
      const trigger = screen.getByRole('button', { name: /Deep Reasoning/ })
      expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
      fireEvent.click(trigger)
      const options = screen.getAllByRole('option')
      expect(options.length).toBeGreaterThan(0)
      fireEvent.click(screen.getByRole('option', { name: /Fast/ }))
      expect(screen.getByRole('button', { name: /Fast/ })).toBeInTheDocument()
    })

    it('shows the no-models label for an empty list', () => {
      render(<previews.PromptComposerControlsDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Toggle empty models' }))
      expect(screen.getByRole('button', { name: 'No models configured' })).toBeDisabled()
      expect(screen.queryByRole('button', { name: 'Deep Reasoning' })).toBeNull()
    })
  })

  describe('PromptComposer attachments', () => {
    it('adds a file through the attach control and removes it again', () => {
      render(<previews.PromptComposerAttachmentsDemo />)
      expect(screen.getByRole('button', { name: 'Attach files' })).toBeInTheDocument()

      const input = document.querySelector('input[type="file"]') as HTMLInputElement
      expect(input).not.toBeNull()
      fireEvent.change(input, {
        target: { files: [new File(['x'], 'brief.md', { type: 'text/markdown' })] },
      })

      expect(screen.getByText('brief.md')).toBeInTheDocument()
      const remove = screen.getByRole('button', { name: 'Remove brief.md' })
      fireEvent.click(remove)
      expect(screen.queryByText('brief.md')).toBeNull()
    })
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

    it('shows a structured tool step in both locales', () => {
      for (const zh of [false, true]) {
        const view = <previews.ProcessTimelineDemo />
        render(zh ? <Zh>{view}</Zh> : view)
        fireEvent.click(screen.getByRole('button', { name: /Finish|完成/ }))
        fireEvent.click(screen.getByRole('button', { name: /Worked for 47s|用时 47 秒/ }))
        expect(screen.getByText('sort')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: /Ran sort|已运行 sort/ }))
        expect(screen.getByText('Input')).toBeInTheDocument()
        expect(screen.getByText('[7, 3, 2, 0, -1]')).toBeInTheDocument()
        cleanup()
      }
    })

    it('shows the tool-call icon and status dot in both locales', () => {
      for (const zh of [false, true]) {
        const view = <previews.ProcessTimelineDemo />
        const { container } = render(zh ? <Zh>{view}</Zh> : view)
        fireEvent.click(screen.getByRole('button', { name: /Finish|完成/ }))
        fireEvent.click(screen.getByRole('button', { name: /Worked for 47s|用时 47 秒/ }))
        expect(container.querySelector('[data-mt-tool-icon="wrench"]')).not.toBeNull()
        expect(container.querySelector('[data-mt-tool-call]')).not.toBeNull()
        expect(container.querySelector('[data-mt-tool-status="done"]')).not.toBeNull()
        expect(screen.getByText('grepFiles')).toBeInTheDocument()
        cleanup()
      }
    })

    it('shows the skill icon and badge in both locales', () => {
      for (const zh of [false, true]) {
        const view = <previews.ProcessTimelineDemo />
        const { container } = render(zh ? <Zh>{view}</Zh> : view)
        fireEvent.click(screen.getByRole('button', { name: /Finish|完成/ }))
        fireEvent.click(screen.getByRole('button', { name: /Worked for 47s|用时 47 秒/ }))
        expect(container.querySelector('[data-mt-tool-icon="skill"]')).not.toBeNull()
        expect(screen.getByText('workspace-summary')).toBeInTheDocument()
        cleanup()
      }
    })

    it('shows the nested agent step and its children in both locales', () => {
      for (const zh of [false, true]) {
        const view = <previews.ProcessTimelineDemo />
        const { container } = render(zh ? <Zh>{view}</Zh> : view)
        fireEvent.click(screen.getByRole('button', { name: /Finish|完成/ }))
        fireEvent.click(screen.getByRole('button', { name: /Worked for 47s|用时 47 秒/ }))
        expect(container.querySelector('[data-mt-tool-icon="agent"]')).not.toBeNull()
        expect(container.querySelector('[data-mt-step-kind="agent"]')).not.toBeNull()
        expect(
          container.querySelector('[data-mt-step-kind="agent"] [data-mt-step-kind="search"]'),
        ).not.toBeNull()
        expect(screen.getByText(zh ? '子代理' : 'subagent')).toBeInTheDocument()
        cleanup()
      }
    })

    it('uses the Chinese labels under zh', () => {
      render(<Zh><previews.ProcessTimelineDemo /></Zh>)
      expect(screen.getByRole('button', { name: /正在处理…/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: '完成' }))
      expect(screen.getByRole('button', { name: /用时 47 秒/ })).toBeInTheDocument()
      expect(screen.queryByText(/Worked for|Working…/)).toBeNull()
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

  describe('ChatMessage action bar', () => {
    it('toggles feedback, navigates branches and reports regenerate', () => {
      render(<previews.ChatMessageActionsDemo />)
      const good = screen.getByRole('button', { name: 'Good response' })
      expect(good).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(good)
      expect(good).toHaveAttribute('aria-pressed', 'true')
      fireEvent.click(good) // the controlled value is cleared back to null
      expect(good).toHaveAttribute('aria-pressed', 'false')

      expect(screen.getByText('‹ 1/3 ›')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Previous branch' })).toBeDisabled()
      fireEvent.click(screen.getByRole('button', { name: 'Next branch' }))
      expect(screen.getByText('‹ 2/3 ›')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }))
      expect(screen.getByText(/Regenerate requests:/)).toHaveTextContent('1')
    })

    it('edits a user message through the local editor', () => {
      render(<previews.ChatMessageActionsDemo />)
      fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
      const box = screen.getByRole('textbox', { name: 'Edit' })
      fireEvent.change(box, { target: { value: 'Summarize the changelog.' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save' }))
      expect(screen.getByText('Summarize the changelog.')).toBeInTheDocument()
    })

    it('hides the action bar and its custom actions while error is set, and retries', () => {
      render(<previews.ChatMessageActionsDemo />)
      const user = document.querySelector('[data-message-id="actions-user"]') as HTMLElement
      expect(within(user).getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
      expect(within(user).getByRole('button', { name: 'Pin' })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Toggle error' }))
      expect(within(user).queryByRole('group', { name: 'Message actions' })).toBeNull()
      expect(within(user).queryByRole('button', { name: 'Pin' })).toBeNull()
      expect(within(user).getByRole('alert')).toHaveTextContent('The reply could not be loaded.')

      fireEvent.click(within(user).getByRole('button', { name: 'Retry' }))
      expect(within(user).getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
    })

    it('uses Chinese action labels and a Chinese retry label under zh', () => {
      render(<Zh><previews.ChatMessageActionsDemo /></Zh>)
      expect(screen.getByRole('button', { name: '编辑' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '有帮助' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '重新生成' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: '切换错误态' }))
      expect(screen.getByRole('button', { name: '重试' })).toBeInTheDocument()
      expect(screen.getByText('回复加载失败。')).toBeInTheDocument()
    })
  })

  describe('Conversation', () => {
    it('renders a log of messages and appends to it', () => {
      render(<previews.ConversationDemo />)
      const log = screen.getByRole('log', { name: 'Message list' })
      expect(log).toHaveAttribute('data-slot', 'conversation')
      expect(within(log).getByText(/How do I keep a long thread/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Add a message' }))
      expect(within(log).getByText('A new reply arrived while you were reading.')).toBeInTheDocument()
    })

    it('shows Scroll to bottom only after scrolling away, and follows on click', () => {
      render(<previews.ConversationDemo />)
      const log = screen.getByRole('log')
      Object.defineProperty(log, 'scrollHeight', { configurable: true, writable: true, value: 1000 })
      Object.defineProperty(log, 'clientHeight', { configurable: true, writable: true, value: 400 })
      Object.defineProperty(log, 'scrollTop', { configurable: true, writable: true, value: 0 })
      expect(screen.queryByRole('button', { name: 'Scroll to bottom' })).toBeNull()
      log.scrollTop = 100
      fireEvent.scroll(log)
      expect(screen.getByRole('button', { name: 'Scroll to bottom' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Scroll to bottom' }))
      expect(log.scrollTop).toBe(1000)
      expect(screen.queryByRole('button', { name: 'Scroll to bottom' })).toBeNull()
    })

    it('uses Chinese copy under zh', () => {
      render(<Zh><previews.ConversationDemo /></Zh>)
      expect(screen.getByRole('log', { name: '消息列表' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: '添加一条消息' }))
      expect(screen.getByText('你正在阅读时又收到一条新回复。')).toBeInTheDocument()
    })
  })

  describe('ToolApproval', () => {
    it('starts pending with enabled buttons and reports both decisions', () => {
      const { container } = render(<previews.ToolApprovalDemo />)
      expect(container.querySelector('[data-slot="tool-approval"]')).toHaveAttribute('data-status', 'pending')
      expect(container.querySelector('[data-slot="tool-approval-args"]')).toHaveTextContent('pnpm test')
      for (const name of ['Approve', 'Deny']) {
        expect(screen.getByRole('button', { name })).toBeEnabled()
      }

      fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
      expect(screen.getByText('Approved')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()

      fireEvent.click(screen.getByRole('button', { name: 'Ask again' }))
      fireEvent.click(screen.getByRole('button', { name: 'Deny' }))
      expect(screen.getByText('Denied')).toBeInTheDocument()
    })

    it('settles the scripted decision through an effect timer', () => {
      render(<previews.ToolApprovalDemo />)
      advance(2600)
      expect(screen.getByText('Approved')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    })

    it('uses Chinese labels under zh', () => {
      render(<Zh><previews.ToolApprovalDemo /></Zh>)
      expect(screen.getByText('参数')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '批准' })).toBeEnabled()
      expect(screen.getByRole('button', { name: '拒绝' })).toBeEnabled()
      fireEvent.click(screen.getByRole('button', { name: '批准' }))
      expect(screen.getByText('已批准')).toBeInTheDocument()
    })

    it('draws a waiting step as a ToolApproval through renderStepDetail', () => {
      render(<previews.ToolApprovalWaitingDemo />)
      const step = screen.getByRole('button', { name: /run-command/ })
      expect(step).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(step)
      expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled()
      expect(screen.getByRole('button', { name: 'Deny' })).toBeEnabled()

      // The preview's local state stands in for the host runtime.
      fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
      expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
      const region = screen.getByRole('region', { name: /run-command/ })
      expect(region).toHaveTextContent('Waiting for approval to run pnpm test.')
      // A non-waiting step returns nothing from renderStepDetail, so the
      // timeline draws its own plain-text body instead of a preview-owned card.
      expect(region.textContent).toBe('Waiting for approval to run pnpm test.')
      expect(within(region).queryByRole('button')).toBeNull()
      expect(region.querySelector('[data-slot="tool-approval"]')).toBeNull()
    })

    it('draws Chinese approval labels in a waiting step under zh', () => {
      render(<Zh><previews.ToolApprovalWaitingDemo /></Zh>)
      fireEvent.click(screen.getByRole('button', { name: /run-command/ }))
      expect(screen.getByRole('button', { name: '批准' })).toBeEnabled()
      expect(screen.getByRole('button', { name: '拒绝' })).toBeEnabled()
    })
  })
})
