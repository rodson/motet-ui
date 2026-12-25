import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import type { ToolApprovalLabels as ExportedToolApprovalLabels } from '@/ai'
import { ToolApproval } from '@/components/ai/tool-approval'
import { MotetProvider } from '@/components/foundation/provider'
import type { MotetLabels } from '@/lib/motet-labels'

const ARGS_SLOT = '[data-slot="tool-approval-args"]'

describe('ToolApproval', () => {
  it('shows approve and deny only while pending and calls their callbacks', async () => {
    const user = userEvent.setup()
    const onApprove = vi.fn()
    const onDeny = vi.fn()
    const { container, rerender } = render(
      <ToolApproval
        title="Run shell command"
        description="Runs npm test in the workspace"
        className="extra"
        data-x="1"
        aria-label="Approval for shell command"
        onApprove={onApprove}
        onDeny={onDeny}
      />,
    )

    const root = container.firstElementChild as HTMLElement
    expect(root).toHaveAttribute('data-slot', 'tool-approval')
    expect(root).toHaveAttribute('data-status', 'pending')
    expect(root).toHaveClass('extra')
    expect(root).toHaveAttribute('data-x', '1')
    expect(root).toHaveAttribute('aria-label', 'Approval for shell command')
    // `title` is the tool name text, not the HTML title attribute.
    expect(root).not.toHaveAttribute('title')
    expect(screen.getByText('Run shell command')).toBeInTheDocument()
    expect(screen.getByText('Runs npm test in the workspace')).toBeInTheDocument()

    const approve = screen.getByRole('button', { name: 'Approve' })
    const deny = screen.getByRole('button', { name: 'Deny' })
    for (const button of [approve, deny]) {
      expect(button).toHaveAttribute('type', 'button')
      expect(button).toHaveAttribute('aria-label')
      expect(button.className).toContain('focus-visible:ring-2')
    }
    await user.click(approve)
    await user.click(deny)
    expect(onApprove).toHaveBeenCalledTimes(1)
    expect(onDeny).toHaveBeenCalledTimes(1)
    // The host owns the decision: callbacks do not change the local status.
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()

    rerender(
      <ToolApproval
        title="Run shell command"
        status="approved"
        onApprove={onApprove}
        onDeny={onDeny}
      />,
    )
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('renders approved/denied status without clickable buttons', () => {
    const onApprove = vi.fn()
    const onDeny = vi.fn()
    const { container, rerender } = render(
      <ToolApproval title="Delete file" status="approved" onApprove={onApprove} onDeny={onDeny} />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('Delete file')).toBeInTheDocument()
    expect(screen.getByText('Approved').className).toContain('--mt-status-success')
    expect(container.firstElementChild).toHaveAttribute('data-status', 'approved')

    rerender(
      <ToolApproval title="Delete file" status="denied" onApprove={onApprove} onDeny={onDeny} />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('Denied').className).toContain('--mt-status-danger')
    expect(container.firstElementChild).toHaveAttribute('data-status', 'denied')
    expect(onApprove).not.toHaveBeenCalled()
    expect(onDeny).not.toHaveBeenCalled()
  })

  it('renders a zero description', () => {
    const { container, rerender } = render(<ToolApproval title="Fetch" description={0} />)
    const description = container.querySelector('div.mt-1')
    expect(description).toHaveTextContent('0')
    expect(description?.className).toContain('text-[12px]')
    expect(screen.getByText('0')).toBe(description)

    // Truly empty descriptions still add no wrapper.
    rerender(<ToolApproval title="Fetch" description="" />)
    expect(container.querySelector('div.mt-1')).toBeNull()
    rerender(<ToolApproval title="Fetch" />)
    expect(container.querySelector('div.mt-1')).toBeNull()
  })

  it('renders unknown args safely including URLs and cyclic values', () => {
    const cyclic: Record<string, unknown> = {
      url: 'https://example.com/a.png',
      nested: { n: 42 },
      big: 10n,
      fn: () => {},
      nothing: undefined,
      sym: Symbol('x'),
      tag: '<img src=x onerror=alert(1)>',
    }
    cyclic.self = cyclic
    const { container, rerender } = render(<ToolApproval title="Fetch" args={cyclic} />)

    expect(screen.getByText('Arguments')).toBeInTheDocument()
    const args = container.querySelector(ARGS_SLOT) as HTMLElement
    expect(args).not.toBeNull()
    expect(args.tagName).toBe('PRE')
    expect(args.children).toHaveLength(0)
    expect(args.textContent).toContain('url')
    expect(args.textContent).toContain('https://example.com/a.png')
    expect(args.textContent).toContain('42')
    expect(args.textContent).toContain('[Circular]')
    expect(args.textContent).toContain('<img src=x onerror=alert(1)>')
    // URLs, HTML-like strings and unknown values are plain text, never resources.
    expect(container.querySelector('img, a, script, iframe, link, [src], [href]')).toBeNull()

    rerender(<ToolApproval title="Fetch" args="plain" />)
    expect(container.querySelector(ARGS_SLOT)?.textContent).toBe('"plain"')
    rerender(<ToolApproval title="Fetch" />)
    expect(container.querySelector(ARGS_SLOT)).toBeNull()
  })

  it('bounds long or non-serializable args without throwing', () => {
    const args = {
      long: 'x'.repeat(10_000),
      list: Array.from({ length: 100 }, (_, index) => index),
      map: new Map([['a', 1]]),
      when: new Date(0),
      boom: {
        get bad() {
          throw new Error('nope')
        },
      },
    }
    const { container } = render(<ToolApproval title="Fetch" args={args} />)
    const text = container.querySelector(ARGS_SLOT)?.textContent ?? ''
    expect(text).not.toBe('')
    expect(text.length).toBeLessThanOrEqual(2048)
    expect(text).toContain('…')
    expect(container.querySelector('[src], [href]')).toBeNull()
    expect(container.querySelector(ARGS_SLOT)?.children).toHaveLength(0)
  })

  it('stops reading args entries once the character budget is exhausted', () => {
    const reads: string[] = []
    const trap = (target: Record<string, unknown>, key: string) => {
      Object.defineProperty(target, key, {
        enumerable: true,
        get: () => {
          reads.push(key)
          return 'trap'
        },
      })
    }
    const wideChild = (prefix: string): Record<string, unknown> => {
      const child: Record<string, unknown> = {}
      for (let i = 0; i < 15; i++) child[`${prefix}-value${i}`] = 'y'.repeat(240)
      for (let i = 0; i < 5; i++) trap(child, `${prefix}-trap${i}`)
      return child
    }
    const args: Record<string, unknown> = {}
    for (let i = 0; i < 10; i++) args[`group${i}`] = wideChild(`g${i}`)
    for (let i = 0; i < 10; i++) trap(args, `root-trap${i}`)

    const { container } = render(<ToolApproval title="Fetch" args={args} />)
    const pre = container.querySelector(ARGS_SLOT) as HTMLElement
    const text = pre.textContent ?? ''
    // The work is bounded too: later getters are never read, not merely discarded.
    expect(reads).toEqual([])
    expect(text.length).toBeLessThanOrEqual(2001)
    expect(text).toContain('…')
    expect(text).toContain('group0')
    expect(text).not.toContain('root-trap')
    expect(pre.children).toHaveLength(0)
    expect(container.querySelector('img, [src], [href]')).toBeNull()
  })

  it('bounds ownKeys enumeration', () => {
    const descriptors: string[] = []
    const reads: string[] = []
    const keys = Array.from({ length: 10_000 }, (_, index) => `key${index}`)
    const hostile = new Proxy({} as Record<string, unknown>, {
      ownKeys: () => keys,
      getOwnPropertyDescriptor: (_target, key) => {
        descriptors.push(String(key))
        return { configurable: true, enumerable: true, value: `v-${String(key)}` }
      },
      get: (_target, key) => {
        reads.push(String(key))
        return 'x'.repeat(241)
      },
    })
    const { container, rerender } = render(<ToolApproval title="Fetch" args={hostile} />)
    const pre = container.querySelector(ARGS_SLOT) as HTMLElement
    // Only MAX_ENTRIES + 1 own keys are inspected; Object.keys reads all 10k.
    expect(descriptors.length).toBeLessThanOrEqual(21)
    expect(reads.length).toBeLessThanOrEqual(20)
    expect(pre.tagName).toBe('PRE')
    expect(pre.children).toHaveLength(0)
    const text = pre.textContent ?? ''
    expect(text.length).toBeLessThanOrEqual(2001)
    expect(text).toContain('key0')
    expect(text).toContain('…')
    expect(container.querySelector('img, a, script, iframe, link, [src], [href]')).toBeNull()

    // A throwing ownKeys trap is tolerated without crashing the render.
    const throwing = new Proxy({}, { ownKeys() { throw new Error('nope') } })
    rerender(<ToolApproval title="Fetch" args={throwing} />)
    expect(container.querySelector(ARGS_SLOT)?.textContent).toContain('[Unavailable]')
    expect(container.querySelector(ARGS_SLOT)?.children).toHaveLength(0)
    expect(container.querySelector('img, [src], [href]')).toBeNull()
  })

  it('stops reading getters once the budget is exhausted', () => {
    const reads: string[] = []
    const args: Record<string, unknown> = {}
    // Seven long values leave just enough room for `, `, the next key and `: `.
    for (let i = 0; i < 7; i++) args[`k${i}`] = 'x'.repeat(241)
    const longKey = `trap-${'z'.repeat(250)}`
    Object.defineProperty(args, longKey, {
      enumerable: true,
      get: () => {
        reads.push(longKey)
        return 'never read'
      },
    })

    const { container } = render(<ToolApproval title="Fetch" args={args} />)
    const pre = container.querySelector(ARGS_SLOT) as HTMLElement
    expect(reads).toEqual([])
    const text = pre.textContent ?? ''
    expect(text.length).toBeLessThanOrEqual(2001)
    expect(text).toContain('k0')
    expect(text).toContain('…')
    expect(pre.children).toHaveLength(0)
    expect(container.querySelector('img, [src], [href]')).toBeNull()
  })

  it('localizes labels', () => {
    const labels: ExportedToolApprovalLabels = {
      approve: '批准',
      deny: '拒绝',
      approved: '已批准',
      denied: '已拒绝',
      arguments: '参数',
    }
    const { container, rerender } = render(
      <ToolApproval
        title="删除文件"
        args={{ path: '/tmp/a' }}
        labels={labels}
        onApprove={() => {}}
        onDeny={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: '批准' })).toHaveTextContent('批准')
    expect(screen.getByRole('button', { name: '拒绝' })).toHaveTextContent('拒绝')
    expect(screen.getByText('参数')).toBeInTheDocument()
    expect(screen.queryByText('Arguments')).toBeNull()

    rerender(<ToolApproval title="删除文件" status="approved" labels={labels} />)
    expect(screen.getByText('已批准')).toBeInTheDocument()
    expect(screen.queryByText('Approved')).toBeNull()
    rerender(<ToolApproval title="删除文件" status="denied" labels={labels} />)
    expect(screen.getByText('已拒绝')).toBeInTheDocument()

    // Non-string ReactNode labels stay visible; aria-label needs a readable string.
    rerender(
      <ToolApproval
        title="删除文件"
        args={{ path: '/tmp/a' }}
        labels={{ approve: <span>允许</span> }}
        onApprove={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveTextContent('允许')
    expect(screen.getByText('Arguments')).toBeInTheDocument()

    // A ReactNode arguments label stays visible without invalid <p> nesting.
    rerender(
      <ToolApproval
        title="删除文件"
        args={{ path: '/tmp/a' }}
        labels={{ arguments: <p>参数详情</p> }}
      />,
    )
    expect(screen.getByText('参数详情')).toBeInTheDocument()
    expect(container.querySelector('p p')).toBeNull()
  })

  it('keeps pending buttons visible but disabled without callbacks', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<ToolApproval title="Run shell command" />)
    const approve = screen.getByRole('button', { name: 'Approve' })
    const deny = screen.getByRole('button', { name: 'Deny' })
    expect(approve).toBeDisabled()
    expect(deny).toBeDisabled()
    await user.click(approve)
    await user.click(deny)
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()

    rerender(<ToolApproval title="Run shell command" onApprove={() => {}} />)
    expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Deny' })).toBeDisabled()
  })

  it('has no a11y violations', async () => {
    const { container, rerender } = render(
      <div className="motet">
        <ToolApproval
          title="Run shell command"
          description="Runs npm test"
          args={{ command: 'npm test' }}
          onApprove={() => {}}
          onDeny={() => {}}
        />
      </div>,
    )
    expect(await axe(container)).toHaveNoViolations()
    rerender(
      <div className="motet">
        <ToolApproval title="Run shell command" status="denied" args={{ command: 'npm test' }} />
      </div>,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('provider labels', () => {
  const providerLabels: MotetLabels = {
    approve: '批准',
    deny: '拒绝',
    approved: '已批准',
    denied: '已拒绝',
    arguments: '参数',
  }

  it('uses provider labels for step copy and approval buttons', () => {
    const { rerender } = render(
      <MotetProvider labels={providerLabels}>
        <ToolApproval title="删除文件" args={{ path: '/tmp/a' }} onApprove={() => {}} onDeny={() => {}} />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '批准' })).toHaveAttribute('title', '批准')
    expect(screen.getByRole('button', { name: '拒绝' })).toBeInTheDocument()
    expect(screen.getByText('参数')).toBeInTheDocument()
    expect(screen.queryByText('Arguments')).toBeNull()

    rerender(
      <MotetProvider labels={providerLabels}>
        <ToolApproval title="删除文件" status="approved" />
      </MotetProvider>,
    )
    expect(screen.getByText('已批准')).toBeInTheDocument()
    rerender(
      <MotetProvider labels={providerLabels}>
        <ToolApproval title="删除文件" status="denied" />
      </MotetProvider>,
    )
    expect(screen.getByText('已拒绝')).toBeInTheDocument()

    // The per-component `labels` prop wins; omitted context keys stay English.
    rerender(
      <MotetProvider labels={{ approve: '批准', arguments: '参数' }}>
        <ToolApproval title="删除文件" args={{}} labels={{ approve: '通过' }} onApprove={() => {}} />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: '通过' })).toHaveAttribute('title', '通过')
    expect(screen.getByRole('button', { name: 'Deny' })).toBeInTheDocument()
    expect(screen.getByText('参数')).toBeInTheDocument()

    // Non-string context labels stay visible only behind the English aria-label.
    rerender(
      <MotetProvider labels={{ approve: <span>允许</span> }}>
        <ToolApproval title="删除文件" onApprove={() => {}} onDeny={() => {}} />
      </MotetProvider>,
    )
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveTextContent('允许')
    expect(screen.getByRole('button', { name: 'Deny' })).toBeInTheDocument()
  })
})
