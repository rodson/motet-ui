import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FrameworkProvider } from 'fumadocs-core/framework'
import { I18nProvider } from 'fumadocs-ui/contexts/i18n'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { RuntimeRecipesTurn } from '@/components/previews/guides'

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

/** Renders the finished assistant turn and opens its collapsed process part. */
function openTurn(zh: boolean): HTMLElement {
  const view = <RuntimeRecipesTurn />
  const { container } = render(zh ? <Zh>{view}</Zh> : view)
  fireEvent.click(screen.getByRole('button', { name: 'Worked for 2.4s' }))
  return container.querySelector('[data-message-id="runtime-answer"]') as HTMLElement
}

describe('runtime recipes turn', () => {
  it('shows the localized diff and terminal bodies through renderStepDetail', () => {
    for (const zh of [false, true]) {
      const answer = openTurn(zh)
      const edit = zh ? '更新限流器' : 'Update the rate limiter'
      const command = zh ? '运行测试' : 'Run the test suite'
      fireEvent.click(screen.getByRole('button', { name: new RegExp(edit) }))
      fireEvent.click(screen.getByRole('button', { name: new RegExp(command) }))

      // Code text is the same in both locales; only the host-owned titles and
      // step labels follow the page locale.
      for (const needle of [
        'src/lib/rates.ts',
        '- const limit = 120',
        '+ const limit = 200',
        '$ pnpm test --filter rates',
        '12 passed',
      ]) {
        expect(answer, needle).toHaveTextContent(needle)
      }
      expect(answer).toHaveTextContent(zh ? '改动文件' : 'Changed file')
      expect(answer).toHaveTextContent(zh ? '终端输出' : 'Terminal output')
      // The expanded CodeBlock bodies still own the diff path and the test result.
      expect(within(answer).getByRole('region', { name: 'src/lib/rates.ts' })).toHaveTextContent(
        'src/lib/rates.ts',
      )
      expect(within(answer).getByRole('region', { name: 'bash code' })).toHaveTextContent('12 passed')
      expect(answer).not.toHaveTextContent(zh ? 'Update the rate limiter' : '更新限流器')
      expect(answer).not.toHaveTextContent(zh ? 'Run the test suite' : '运行测试')
      cleanup()
    }
  })

  it('falls back to the timeline body for other steps', () => {
    for (const zh of [false, true]) {
      const answer = openTurn(zh)
      const label = zh ? '检查配置' : 'Check the config'
      fireEvent.click(screen.getByRole('button', { name: new RegExp(label) }))
      const region = within(answer).getByRole('region', { name: new RegExp(label) })
      expect(region).toHaveTextContent(zh ? '配置里已经使用新的限值。' : 'The config already uses the new limit.')
      expect(answer).not.toHaveTextContent('- const limit = 120')
      cleanup()
    }
  })
})
