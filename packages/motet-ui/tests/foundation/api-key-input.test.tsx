import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiKeyInput } from '@/components/foundation/api-key-input'
import { MotetProvider } from '@/components/foundation/provider'
import type { MotetLabels } from '@/lib/motet-labels'

const KEY = 'sk-test-1234567890abcdefWXYZ'

afterEach(() => vi.restoreAllMocks())

describe('ApiKeyInput', () => {
  it('masks the value, keeping a short prefix and suffix', () => {
    render(<ApiKeyInput value={KEY} />)
    const input = screen.getByLabelText('API key') as HTMLInputElement
    expect(input.value).not.toContain('1234567890')
    expect(input.value.startsWith('sk-test')).toBe(true)
    expect(input.value.endsWith('WXYZ')).toBe(true)
    expect(input).toHaveAttribute('readonly')
  })

  it('fully masks short values', () => {
    render(<ApiKeyInput value="short" />)
    expect((screen.getByLabelText('API key') as HTMLInputElement).value).toBe('•'.repeat(20))
  })

  it('reveals and hides', async () => {
    const user = userEvent.setup()
    render(<ApiKeyInput value={KEY} />)
    await user.click(screen.getByRole('button', { name: 'Reveal API key' }))
    expect(screen.getByLabelText('API key')).toHaveValue(KEY)
    await user.click(screen.getByRole('button', { name: 'Hide API key' }))
    expect(screen.getByLabelText('API key')).not.toHaveValue(KEY)
  })

  it('copies the real value and fires onCopy on every copy', async () => {
    const user = userEvent.setup()
    const onCopy = vi.fn()
    render(<ApiKeyInput value={KEY} onCopy={onCopy} />)
    await user.click(screen.getByRole('button', { name: 'Copy API key' }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1))
    expect(await navigator.clipboard.readText()).toBe(KEY)
    await user.click(screen.getByRole('button', { name: /cop/i }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(2))
  })

  it('shows copied feedback and resets itself after a delay', async () => {
    const user = userEvent.setup()
    render(<ApiKeyInput value={KEY} copiedResetMs={50} />)
    await user.click(screen.getByRole('button', { name: 'Copy API key' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Copy API key' })).toBeInTheDocument()
  })

  it('uses provider labels for the copy button', async () => {
    const user = userEvent.setup()
    const labels: MotetLabels = { copyApiKey: '复制密钥', copied: '已复制' }
    const first = render(
      <MotetProvider labels={labels}>
        <ApiKeyInput value={KEY} copiedResetMs={50} />
      </MotetProvider>,
    )
    await user.click(screen.getByRole('button', { name: '复制密钥' }))
    expect(await screen.findByRole('button', { name: '已复制' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '复制密钥' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reveal API key' })).toBeInTheDocument()
    first.unmount()

    // Non-string provider labels keep the English aria-label.
    const nonString = render(
      <MotetProvider labels={{ copyApiKey: <strong>复制密钥</strong>, copied: <strong>已复制</strong> }}>
        <ApiKeyInput value={KEY} />
      </MotetProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Copy API key' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
    nonString.unmount()

    // A partial labels object leaves the omitted key English.
    render(
      <MotetProvider labels={{ copyApiKey: '复制密钥' }}>
        <ApiKeyInput value={KEY} />
      </MotetProvider>,
    )
    await user.click(screen.getByRole('button', { name: '复制密钥' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  it('reports clipboard failures through onCopyError and does not fire onCopy', async () => {
    const user = userEvent.setup()
    const failure = new Error('denied')
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(failure)
    const onCopy = vi.fn()
    const onCopyError = vi.fn()
    render(<ApiKeyInput value={KEY} onCopy={onCopy} onCopyError={onCopyError} />)
    await user.click(screen.getByRole('button', { name: 'Copy API key' }))
    await waitFor(() => expect(onCopyError).toHaveBeenCalledWith(failure))
    expect(onCopy).not.toHaveBeenCalled()
  })

  it('reports a missing clipboard through onCopyError', async () => {
    const user = userEvent.setup()
    const onCopyError = vi.fn()
    render(<ApiKeyInput value={KEY} onCopyError={onCopyError} />)
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue(undefined as never)
    await user.click(screen.getByRole('button', { name: 'Copy API key' }))
    expect(onCopyError).toHaveBeenCalledTimes(1)
  })

  it('is editable only while revealed and when onChange is given', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ApiKeyInput value="abc" onChange={onChange} />)
    const input = screen.getByLabelText('API key')
    expect(input).toHaveAttribute('readonly')
    await user.click(screen.getByRole('button', { name: 'Reveal API key' }))
    expect(input).not.toHaveAttribute('readonly')
    await user.type(input, 'd')
    expect(onChange).toHaveBeenCalledWith('abcd')
  })

  it('merges className on the root', () => {
    const { container } = render(<ApiKeyInput value={KEY} className="custom-x" />)
    expect(container.firstElementChild?.classList.contains('custom-x')).toBe(true)
  })

  it('has no a11y violations', async () => {
    const { container } = render(<ApiKeyInput value={KEY} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
