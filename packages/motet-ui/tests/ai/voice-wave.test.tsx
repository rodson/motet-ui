import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import { VoiceWave } from '@/components/ai/voice-wave'

describe('VoiceWave', () => {
  it('has accessible names on the buttons', async () => {
    const user = userEvent.setup()
    const onToggleMute = vi.fn()
    const onEnd = vi.fn()
    const { rerender } = render(
      <VoiceWave state="listening" onToggleMute={onToggleMute} onEnd={onEnd} />,
    )
    await user.click(screen.getByRole('button', { name: 'Mute microphone' }))
    await user.click(screen.getByRole('button', { name: 'End voice session' }))
    expect(onToggleMute).toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalled()
    rerender(<VoiceWave state="listening" muted onToggleMute={onToggleMute} />)
    expect(screen.getByRole('button', { name: 'Unmute microphone' })).toBeInTheDocument()
  })

  it('announces the status label in a polite live region', () => {
    render(<VoiceWave state="speaking" />)
    const label = screen.getByText('Speaking…')
    expect(label.closest('[aria-live]')).toHaveAttribute('aria-live', 'polite')
  })

  it('uses default labels and allows overrides', () => {
    const { rerender } = render(<VoiceWave state="idle" />)
    expect(screen.getByText('Waiting for voice input')).toBeInTheDocument()
    rerender(<VoiceWave state="thinking" />)
    expect(screen.getByText('Thinking…')).toBeInTheDocument()
    rerender(<VoiceWave state="listening" muted />)
    expect(screen.getByText('Microphone muted')).toBeInTheDocument()
    rerender(<VoiceWave state="listening" labels={{ listening: 'Escuchando' }} />)
    expect(screen.getByText('Escuchando')).toBeInTheDocument()
  })

  it('scales bar amplitude by level', () => {
    const { container, rerender } = render(<VoiceWave state="listening" />)
    const bars = () => Array.from(container.querySelectorAll<HTMLElement>('[aria-hidden="true"] > span'))
    const full = bars()[2]!.style.height
    expect(full).toBe('85%')
    rerender(<VoiceWave state="listening" level={0.5} />)
    expect(bars()[2]!.style.height).toBe('42.5%')
    rerender(<VoiceWave state="listening" level={5} />)
    expect(bars()[2]!.style.height).toBe('85%')
  })

  it('has no demo product copy', () => {
    const { container } = render(<VoiceWave state="speaking" />)
    expect(container.textContent).not.toMatch(/Aether/)
  })

  it('has no a11y violations', async () => {
    const { container } = render(<VoiceWave state="listening" onToggleMute={() => {}} onEnd={() => {}} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
