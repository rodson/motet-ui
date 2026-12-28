import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FrameworkProvider } from 'fumadocs-core/framework'
import { I18nProvider } from 'fumadocs-ui/contexts/i18n'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { RuntimeReducerDemo } from '@/components/previews/guides'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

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

const answer = (container: HTMLElement) =>
  container.querySelector('[data-message-id="runtime-reducer-answer"]') as HTMLElement

describe('runtime reducer demo', () => {
  it('folds scripted events into parts as the host steps through them', () => {
    const { container } = render(<RuntimeReducerDemo />)
    expect(answer(container)).not.toBeNull()
    const next = screen.getByRole('button', { name: 'Next event' })
    const reset = screen.getByRole('button', { name: 'Reset' })
    expect(screen.getByText('0 / 4 events')).toBeInTheDocument()
    expect(reset).toBeDisabled()

    fireEvent.click(next)
    expect(screen.getByText('1 / 4 events')).toBeInTheDocument()
    expect(answer(container)).toHaveTextContent('query_usage')

    fireEvent.click(next)
    fireEvent.click(next)
    fireEvent.click(next)
    expect(screen.getByText('4 / 4 events')).toBeInTheDocument()
    expect(next).toBeDisabled()
    expect(answer(container)).toHaveTextContent('The production key made the most requests.')
    fireEvent.click(within(answer(container)).getByRole('button', { name: /query_usage/ }))
    expect(answer(container)).toHaveTextContent('production 1,284,019 requests')

    fireEvent.click(reset)
    expect(screen.getByText('0 / 4 events')).toBeInTheDocument()
    expect(answer(container)).not.toHaveTextContent('The production key')
  })

  it('localizes the controls, the event arguments and the answer', () => {
    const { container } = render(
      <Zh>
        <RuntimeReducerDemo />
      </Zh>,
    )
    const next = screen.getByRole('button', { name: '下一个事件' })
    fireEvent.click(next)
    fireEvent.click(next)
    fireEvent.click(next)
    fireEvent.click(next)
    expect(answer(container)).toHaveTextContent('这周请求最多的是 production 密钥。')
    fireEvent.click(within(answer(container)).getByRole('button', { name: /query_usage/ }))
    expect(answer(container)).toHaveTextContent('production 1,284,019 次请求')
    expect(screen.getByText('4 / 4 个事件')).toBeInTheDocument()
    cleanup()
  })

  it('is host code: no adapter or runtime imports in the preview module', () => {
    const source = readFileSync(join(import.meta.dirname, '../components/previews/guides.tsx'), 'utf8')
    expect(source).toContain('function appendEvent(')
    expect(source).not.toContain('@langchain/langgraph')
    expect(source).not.toContain('@mastra/core')
    expect(source).not.toContain('@openai/agents')
  })
})
