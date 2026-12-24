import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { PlanStep as ExportedPlanStep } from '@/ai'
import { PlanList, type PlanStep } from '@/components/ai/plan-list'

const steps: PlanStep[] = [
  { id: '1', label: 'Read the brief', status: 'completed', assignee: 'researcher' },
  { id: '2', label: 'Write the report', status: 'in_progress', assignee: 'writer' },
  { id: '3', label: 'Review the diff', status: 'pending' },
]

describe('PlanList', () => {
  it('renders each assignee as plain text on the right of its step', () => {
    const { container } = render(<PlanList steps={steps} />)
    const rows = container.querySelectorAll('[data-mt-plan-step]')
    expect(rows).toHaveLength(3)
    const first = within(rows[0] as HTMLElement)
    expect(first.getByText('researcher')).toBeInTheDocument()
    expect(first.getByText('researcher')).toHaveAttribute('data-mt-plan-assignee')
    expect((rows[0] as HTMLElement).querySelector('[data-mt-plan-assignee]')).toHaveTextContent('researcher')
    expect((rows[1] as HTMLElement).querySelector('[data-mt-plan-assignee]')).toHaveTextContent('writer')
    expect((rows[2] as HTMLElement).querySelector('[data-mt-plan-assignee]')).toBeNull()
  })

  it('keeps the status label and step label alongside the assignee', () => {
    render(<PlanList steps={steps} />)
    const row = screen.getByText('Read the brief').closest('[data-mt-plan-step]') as HTMLElement
    expect(within(row).getByText('Completed')).toBeInTheDocument()
    expect(within(row).getByText('researcher')).toBeInTheDocument()
  })

  it('clips an assignee longer than 64 characters', () => {
    const long: PlanStep[] = [
      { id: 'l', label: 'Long', status: 'in_progress', assignee: 'a'.repeat(80) },
      { id: 'b', label: 'Boundary', status: 'pending', assignee: 'b'.repeat(64) },
    ]
    const { container } = render(<PlanList steps={long} />)
    const clipped = container.querySelector('[data-mt-plan-assignee]')
    expect(clipped).toHaveTextContent(`${'a'.repeat(64)}…`)
    expect(clipped?.textContent).toBe(`${'a'.repeat(64)}…`)
    expect(container.textContent).not.toContain('a'.repeat(65))
    const boundary = screen.getByText('b'.repeat(64))
    expect(boundary).toBeInTheDocument()
    expect(boundary).toHaveAttribute('data-mt-plan-assignee')
  })

  it('renders an assignee containing HTML as text without injecting markup', () => {
    const hostile: PlanStep[] = [
      {
        id: 'x',
        label: 'Injected',
        status: 'pending',
        assignee: '<script>alert(1)</script><img src=x onerror=alert(2)>',
      },
    ]
    const { container } = render(<PlanList steps={hostile} />)
    const assignee = container.querySelector('[data-mt-plan-assignee]')
    expect(assignee).toHaveTextContent('<script>alert(1)</script><img src=x onerror=alert(2)>')
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(assignee?.children).toHaveLength(0)
  })

  it('accepts assignee through the PlanStep exported from motet-ui/ai', () => {
    const exported: ExportedPlanStep = {
      id: 'e',
      label: 'Exported',
      status: 'pending',
      assignee: 'planner',
    }
    const { container } = render(<PlanList steps={[exported]} />)
    expect(container.querySelector('[data-mt-plan-assignee]')).toHaveTextContent('planner')
  })

  it('renders nothing without steps', () => {
    const { container } = render(<PlanList steps={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
})
