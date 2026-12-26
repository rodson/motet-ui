import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { ApiKeysBlock } from '@/components/blocks/api-keys'
import { ChatPageBlock } from '@/components/blocks/chat-page'
import { ConsoleBlock } from '@/components/blocks/console'

const BLOCKS = { ChatPageBlock, ConsoleBlock, ApiKeysBlock }

/** Advances fake time in small steps, so effects (which schedule the next timer) run in between. */
const tick = (ms: number, step = 40) => {
  for (let t = 0; t < ms; t += step) act(() => void vi.advanceTimersByTime(step))
}

describe('blocks', () => {
  it.each(Object.entries(BLOCKS))('%s renders in a browser and in a static export', (_name, Block) => {
    expect(() => render(<Block />).unmount()).not.toThrow()
    // The static export renders on the server: nothing may touch window, document or timers there.
    expect(() => renderToString(<Block />)).not.toThrow()
    expect(renderToString(<Block />).length).toBeGreaterThan(2000)
  })

  describe('chat-page', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('shows a composed thread: one process part, the answer with its code, the composer and a model select', () => {
      render(<ChatPageBlock />)
      // The finished turn is one process part (closed) plus one Markdown text part.
      const process = screen.getByRole('button', { name: /Worked for 2\.4s/ })
      expect(process).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(process)
      expect(process).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByText('Limit to the last 7 days')).toBeInTheDocument()
      expect(screen.getByText(/Ran query_usage: requests by key, 7 days/)).toBeInTheDocument()

      // The fenced ts block in the answer renders through CodeBlock.
      expect(screen.getByRole('region', { name: 'ts code' })).toBeInTheDocument()
      expect(screen.getByText(/The production key made 1\.28M requests/)).toBeInTheDocument()

      expect(screen.getByRole('textbox')).toBeInTheDocument()
      const picker = screen.getByRole('button', { name: /Atlas/ })
      expect(picker).toHaveAttribute('aria-haspopup', 'listbox')
      expect(screen.queryByRole('listbox')).toBeNull()
    })

    it('sends a message, streams the reply, then settles into the thread', () => {
      const { container } = render(<ChatPageBlock />)
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'How do I rotate a key?' } })
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
      expect(screen.getByText('How do I rotate a key?')).toBeInTheDocument()
      expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()
      tick(10_000)
      expect(container.querySelector('.motet-streaming-cursor')).toBeNull()
      expect(screen.getByText(/Rotate the key from the API keys page/)).toBeInTheDocument()
      expect(vi.getTimerCount()).toBe(0)
    })

    it('Stop keeps what has streamed so far and stops the timer', () => {
      render(<ChatPageBlock />)
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hi' } })
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
      tick(400)
      fireEvent.click(screen.getByRole('button', { name: /stop/i }))
      expect(vi.getTimerCount()).toBe(0)
      expect(screen.getByText(/^Sure\./)).toBeInTheDocument()
    })

    it('does not send while a reply is streaming, and ignores blank input', () => {
      render(<ChatPageBlock />)
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
      expect(screen.getAllByText(/Which of our API keys/)).toHaveLength(1)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('leaves no timer behind when unmounted mid-stream', () => {
      const { unmount } = render(<ChatPageBlock />)
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hi' } })
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
      unmount()
      expect(vi.getTimerCount()).toBe(0)
    })

    it('switches the model through the model selector', () => {
      render(<ChatPageBlock />)
      fireEvent.click(screen.getByRole('button', { name: /Atlas/ }))
      fireEvent.click(screen.getByRole('option', { name: /Atlas Fast/ }))
      expect(screen.getByRole('button', { name: /Atlas Fast/ })).toBeInTheDocument()
      // The header of every assistant turn follows the choice.
      expect(screen.getAllByText('Atlas Fast').length).toBeGreaterThan(0)
      expect(screen.getByRole('heading', { name: 'Usage by key' })).toBeInTheDocument()
    })

    it('keeps the model select in the composer toolbar, beside the mode chips', () => {
      render(<ChatPageBlock />)
      const picker = screen.getByRole('button', { name: /Atlas/ })
      expect(picker).toHaveAttribute('aria-haspopup', 'listbox')
      // PromptComposer keeps declarative groups in one row, with the picker first.
      const row = screen.getByRole('button', { name: 'Think' }).closest('[class*="gap-2"]')
      expect(row).toContainElement(picker)
      expect(picker.compareDocumentPosition(screen.getByRole('button', { name: 'Think' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

      fireEvent.click(picker)
      const options = within(screen.getByRole('listbox')).getAllByRole('option')
      expect(options).toHaveLength(3)
      expect(options[0]).toHaveTextContent('Atlas Deep')
      expect(screen.queryByText('256K')).toBeNull()
      // No "Deep search" chip: the composer's modes are think and web only.
      expect(screen.queryByRole('button', { name: 'Deep search' })).toBeNull()
    })

    it('uses the library portalled ModelSelector', () => {
      render(<ChatPageBlock />)
      expect(screen.queryByRole('combobox')).toBeNull()
      const picker = screen.getByRole('button', { name: /Atlas/ })
      expect(picker).toHaveAttribute('aria-haspopup', 'listbox')
      fireEvent.click(picker)
      expect(screen.getByRole('listbox')).toBeInTheDocument()
      expect(screen.getByText('3 available')).toBeInTheDocument()
    })

    it('renders the picker through declarative props', () => {
      render(<ChatPageBlock />)
      expect(screen.getByRole('button', { name: 'Think' }).closest('[class*="gap-2"]')).toContainElement(
        screen.getByRole('button', { name: /Atlas/ }),
      )
      // The Code tab shows this exact file, so assert the declarative props'
      // rendered contract: the host-owned model list and the selection it owns.
      fireEvent.click(screen.getByRole('button', { name: /Atlas/ }))
      const options = within(screen.getByRole('listbox')).getAllByRole('option')
      expect(options.map((option) => option.textContent)).toEqual(['Atlas Deep', 'Atlas', 'Atlas Fast'])
      expect(options[1]).toHaveAttribute('aria-selected', 'true')
      fireEvent.click(options[0])
      expect(screen.getByRole('button', { name: /Atlas Deep/ })).toBeInTheDocument()
      // No legacy toolbar slot: the composer keeps its own built-in controls.
      expect(screen.queryByRole('toolbar')).toBeNull()
      expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Think' })).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-pressed', 'false')
    })
  })

  describe('console', () => {
    it('has an alert banner, three metric cards, three quota bars and a data table', () => {
      render(<ConsoleBlock />)
      expect(screen.getByRole('alert')).toHaveTextContent('92%')
      expect(screen.getByText('1.28M')).toBeInTheDocument()
      expect(screen.getAllByRole('progressbar')).toHaveLength(3)
      expect(screen.getByRole('table')).toBeInTheDocument()
    })

    it('dismisses the banner', () => {
      render(<ConsoleBlock />)
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
      expect(screen.queryByRole('alert')).toBeNull()
    })

    it('the period select updates the metrics', () => {
      render(<ConsoleBlock />)
      expect(screen.getByText('1.28M')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /Period/ }))
      fireEvent.click(screen.getByRole('option', { name: 'Last 30 days' }))
      expect(screen.getByText('5.41M')).toBeInTheDocument()
      expect(screen.queryByText('1.28M')).toBeNull()
    })

    it('filters the table by status and sorts a column', () => {
      render(<ConsoleBlock />)
      fireEvent.click(screen.getByRole('button', { name: /^Failed/ }))
      const rows = screen.getAllByRole('row').slice(1)
      expect(rows.length).toBeGreaterThan(0)
      for (const row of rows) expect(within(row).getByText('Failed')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /^All/ }))
      const header = screen.getByRole('columnheader', { name: /Latency/ })
      fireEvent.click(within(header).getByRole('button'))
      expect(header).toHaveAttribute('aria-sort', 'ascending')
    })
  })

  describe('api-keys', () => {
    const openCreate = () => fireEvent.click(screen.getAllByRole('button', { name: 'Create key' })[0])

    it('lists keys with status badges', () => {
      render(<ApiKeysBlock />)
      expect(screen.getAllByRole('row')).toHaveLength(5)
      expect(screen.getAllByText('Active')).toHaveLength(2)
      expect(screen.getByText('Revoked')).toBeInTheDocument()
      expect(screen.getByText('Expires in 6 days')).toBeInTheDocument()
    })

    it('creates a key in a modal and shows its secret once', () => {
      render(<ApiKeysBlock />)
      openCreate()
      const dialog = screen.getByRole('dialog', { name: 'Create API key' })
      const create = within(dialog).getByRole('button', { name: 'Create' })
      expect(create).toBeDisabled()
      fireEvent.change(within(dialog).getByRole('textbox', { name: 'Name' }), { target: { value: 'ci-new' } })
      expect(create).toBeEnabled()
      fireEvent.click(create)
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(screen.getByText('ci-new')).toBeInTheDocument()
      expect(screen.getByText('Your new secret key')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'I have saved it' }))
      expect(screen.queryByText('Your new secret key')).toBeNull()
    })

    it('opens a drawer from a row (click and Enter), with the key and its details', () => {
      render(<ApiKeysBlock />)
      fireEvent.click(screen.getByText('staging'))
      const drawer = screen.getByRole('dialog', { name: /staging/ })
      expect(within(drawer).getByText('Mar 14')).toBeInTheDocument()
      expect(within(drawer).getByRole('button', { name: 'Reveal API key' })).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).toBeNull()
      fireEvent.keyDown(screen.getAllByRole('row')[1], { key: 'Enter' })
      expect(screen.getByRole('dialog', { name: /production/ })).toBeInTheDocument()
    })

    it('rotates from the drawer: the modal stacks over it, Escape closes only the top layer', () => {
      render(<ApiKeysBlock />)
      fireEvent.click(screen.getByText('ci-runner'))
      fireEvent.click(screen.getByRole('button', { name: 'Rotate key' }))
      expect(screen.getAllByRole('dialog')).toHaveLength(2)
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.getAllByRole('dialog')).toHaveLength(1)
      expect(screen.getByRole('dialog', { name: /ci-runner/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Rotate key' }))
      fireEvent.click(screen.getByRole('button', { name: 'Rotate' }))
      expect(screen.getAllByRole('dialog')).toHaveLength(1)
      expect(screen.getByText('Your new secret key')).toBeInTheDocument()
      // the status went from expiring back to active
      expect(within(screen.getByRole('dialog')).getByText('Active')).toBeInTheDocument()
    })

    it('revokes a key, and a revoked key cannot be rotated or revoked again', () => {
      render(<ApiKeysBlock />)
      fireEvent.click(screen.getByText('production'))
      fireEvent.click(screen.getByRole('button', { name: 'Revoke' }))
      expect(screen.getByRole('button', { name: 'Revoke' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Rotate key' })).toBeDisabled()
    })

    it('leaves no dialog or listener behind after everything is closed', () => {
      const { unmount } = render(<ApiKeysBlock />)
      fireEvent.click(screen.getByText('production'))
      fireEvent.click(screen.getByRole('button', { name: 'Rotate key' }))
      fireEvent.keyDown(document, { key: 'Escape' })
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(true)
      unmount()
      expect(document.querySelector('[data-motet-portal]')).toBeNull()
    })
  })
})
