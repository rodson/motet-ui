import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { FrameworkProvider } from 'fumadocs-core/framework'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HomePage from '@/app/[lang]/page'
import { DEMO_SCRIPT, DEMO_SCRIPT_ZH, getDemoScript, useSimulatedTurn } from '@/lib/demo'
import { getHomeCopy } from '@/lib/home-copy'

/**
 * Ruling 67: the zh home page plays a Chinese script. The first sentences are
 * spelled out so a script edit has to update them here, and so a silent revert
 * to the English script on the zh page fails.
 */
const EN_FIRST_SENTENCE = 'Render once per frame, not once per token.'
const ZH_FIRST_SENTENCE = '按帧渲染，而不是按 token 渲染。'

/**
 * Renders the real home page (the async server component) for `lang`, inside
 * the router hooks Fumadocs' layout asks for (Next's own are not mounted in
 * jsdom).
 */
async function renderHome(lang: string) {
  const page = await HomePage({ params: Promise.resolve({ lang }) })
  return render(
    <FrameworkProvider
      usePathname={() => `/${lang}/`}
      useParams={() => ({ lang })}
      useRouter={() => ({ push: () => {}, refresh: () => {} })}
    >
      {page}
    </FrameworkProvider>,
  )
}

/** Runs the demo's timers until `text` shows up, failing instead of spinning forever. */
function playUntil(container: HTMLElement, text: string, limit = 3000) {
  for (let i = 0; i < limit && !container.textContent?.includes(text); i++) {
    act(() => {
      vi.advanceTimersToNextTimer()
    })
  }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('demo script per locale', () => {
  it('has a Chinese script of the same shape', () => {
    expect(DEMO_SCRIPT_ZH.reply.startsWith(ZH_FIRST_SENTENCE)).toBe(true)
    expect(DEMO_SCRIPT.reply.startsWith(EN_FIRST_SENTENCE)).toBe(true)
    expect(DEMO_SCRIPT_ZH.process.steps.map((s) => s.id)).toEqual(
      DEMO_SCRIPT.process.steps.map((s) => s.id),
    )
    expect(DEMO_SCRIPT_ZH.process.durationSeconds).toBe(DEMO_SCRIPT.process.durationSeconds)
    expect(DEMO_SCRIPT_ZH.modelName).toBe(DEMO_SCRIPT.modelName)
    // Code is code: identifiers and the code block stay as they are.
    expect(DEMO_SCRIPT_ZH.code).toEqual(DEMO_SCRIPT.code)
  })

  it('picks the script by locale', () => {
    expect(getDemoScript('zh')).toBe(DEMO_SCRIPT_ZH)
    expect(getDemoScript('en')).toBe(DEMO_SCRIPT)
  })

  it('streams a Chinese reply a couple of characters at a time, not in one block', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false, script: DEMO_SCRIPT_ZH }))
    const frames: string[] = []
    for (let i = 0; i < 3000 && result.current.phase !== 'done'; i++) {
      act(() => result.current.advance())
      if (result.current.phase === 'answer') {
        const text = result.current.parts.find((p) => p.type === 'text')
        if (text && text.type === 'text') frames.push(text.text)
      }
    }
    expect(frames.length).toBeGreaterThan(40)
    expect(frames[0].length).toBeLessThanOrEqual(2)
    expect(frames.at(-1)).toBe(DEMO_SCRIPT_ZH.reply)
  })
})

describe('home page demo, per locale', () => {
  it("the zh home page plays the zh reply, never the en one", async () => {
    vi.useFakeTimers()
    const { container } = await renderHome('zh')

    playUntil(container, ZH_FIRST_SENTENCE)

    expect(container.textContent).toContain(ZH_FIRST_SENTENCE)
    expect(container.textContent).not.toContain(EN_FIRST_SENTENCE)
  })

  it('shows localized approval status copy', async () => {
    const en = getHomeCopy('en').demo
    const zh = getHomeCopy('zh').demo
    expect(en.status.approval).toBe('Waiting for approval')
    expect(zh.status.approval).toBe('等待审批')
    const enScore = en.score.find((item) => item.phase === 'approval')
    const zhScore = zh.score.find((item) => item.phase === 'approval')
    expect(enScore?.components).toBe('ToolApproval')
    expect(zhScore?.components).toBe('ToolApproval')
    expect(zhScore?.text).not.toBe(enScore?.text)
    expect(zhScore?.text).toMatch(/[一-龥]/)

    vi.useFakeTimers()
    for (const [lang, status, score, approve] of [
      ['zh', zh.status.approval, zhScore!.text, '批准'],
      ['en', en.status.approval, enScore!.text, 'Approve'],
    ]) {
      const { container, unmount } = await renderHome(lang)
      playUntil(container, status)
      expect(container.textContent).toContain(status)
      expect(container.textContent).toContain(score)
      expect(container.textContent).not.toContain(
        lang === 'zh' ? en.status.approval : zh.status.approval,
      )
      // The waiting step's card uses the locale's labels too.
      fireEvent.click(screen.getByRole('button', { name: /Write file/ }))
      expect(container.querySelector('[data-slot="tool-approval"]')).toHaveAttribute(
        'data-status',
        'pending',
      )
      expect(screen.getByRole('button', { name: approve })).toBeInTheDocument()
      unmount()
    }
  })

  it('shows localized scripted-decision notice', async () => {
    const en = getHomeCopy('en').demo
    const zh = getHomeCopy('zh').demo
    expect(en.decisionNotice).toBe('Decisions are reported only; the turn continues.')
    expect(zh.decisionNotice).not.toBe(en.decisionNotice)
    expect(zh.decisionNotice).toMatch(/[一-龥]/)

    for (const [lang, notice, other] of [
      ['en', en.decisionNotice, zh.decisionNotice],
      ['zh', zh.decisionNotice, en.decisionNotice],
    ]) {
      const { container, unmount } = await renderHome(lang)
      expect(container.textContent).toContain(notice)
      expect(container.textContent).not.toContain(other)
      unmount()
    }
  })

  it('the en home page keeps the en reply', async () => {
    vi.useFakeTimers()
    const { container } = await renderHome('en')

    playUntil(container, EN_FIRST_SENTENCE)

    expect(container.textContent).toContain(EN_FIRST_SENTENCE)
    expect(container.textContent).not.toContain(ZH_FIRST_SENTENCE)
  })
})
