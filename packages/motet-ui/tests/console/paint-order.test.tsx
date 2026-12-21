import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { ModelSelector } from '@/components/ai/model-selector'
import { Modal } from '@/components/console/modal'
import { Select } from '@/components/console/select'
import { Tooltip } from '@/components/foundation/tooltip'

function z(el: Element | null): number {
  return Number((el as HTMLElement).style.zIndex)
}

function trigger(): HTMLElement {
  return document.querySelector('[aria-haspopup="listbox"]') as HTMLElement
}

function backdrop(): HTMLElement {
  return screen.getByRole('dialog').parentElement as HTMLElement
}

describe('overlay paint order inside a Modal', () => {
  it('paints a Select menu above the backdrop', async () => {
    render(
      <Modal open onClose={() => {}} title="Dialog">
        <Select
          aria-label="Expiry"
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
        />
      </Modal>,
    )
    await userEvent.click(trigger())
    const menu = (await screen.findByRole('listbox')).closest('[style*="z-index"]')
    expect(z(menu)).toBeGreaterThan(z(backdrop()))
  })

  it('paints a Tooltip above the backdrop', async () => {
    render(
      <Modal open onClose={() => {}} title="Dialog">
        <Tooltip content="Hint">
          <button>target</button>
        </Tooltip>
      </Modal>,
    )
    await userEvent.hover(await screen.findByText('target'))
    const tip = (await screen.findByRole('tooltip')).closest('[style*="z-index"]')
    expect(z(tip)).toBeGreaterThan(z(backdrop()))
  })

  it('paints a ModelSelector menu above the backdrop', async () => {
    render(
      <Modal open onClose={() => {}} title="Dialog">
        <ModelSelector />
      </Modal>,
    )
    await userEvent.click(trigger())
    const menu = (await screen.findByRole('listbox')).closest('[style*="z-index"]')
    expect(z(menu)).toBeGreaterThan(z(backdrop()))
  })

  it('paints a Modal opened later above an open Select menu', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <Select aria-label="Pick" options={[{ value: 'a', label: 'Alpha' }]} />
          <button onClick={() => setOpen(true)}>open-later</button>
          <Modal open={open} onClose={() => setOpen(false)} title="Later">
            body
          </Modal>
        </>
      )
    }
    render(<Harness />)
    await userEvent.click(trigger())
    const menu = (await screen.findByRole('listbox')).closest('[style*="z-index"]')
    const menuZ = z(menu)
    // The outside click closes the menu in practice; fire the opener directly.
    screen.getByText('open-later').click()
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())
    expect(z(backdrop())).toBeGreaterThan(menuZ)
  })
})
