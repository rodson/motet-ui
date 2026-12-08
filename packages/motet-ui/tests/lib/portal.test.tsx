import { render, screen, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MotetPortal } from '@/lib/portal'

describe('MotetPortal', () => {
  it('renders into document.body inside a .motet wrapper', async () => {
    render(
      <MotetPortal>
        <span>overlay</span>
      </MotetPortal>,
    )
    const node = await screen.findByText('overlay')
    const wrapper = node.closest('.motet')
    expect(wrapper).not.toBeNull()
    expect(wrapper).toHaveAttribute('data-motet-portal')
    expect(wrapper?.parentElement).toBe(document.body)
    expect(wrapper).not.toHaveAttribute('data-mt-theme')
  })

  it('copies the theme from the themeFrom ancestor .motet', async () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <div className="motet" data-mt-theme="paper">
        <button ref={ref}>trigger</button>
        <MotetPortal themeFrom={ref}>
          <span>overlay</span>
        </MotetPortal>
      </div>,
    )
    await waitFor(() => expect(screen.getByText('overlay')).toBeInTheDocument())
    expect(screen.getByText('overlay').closest('[data-motet-portal]')).toHaveAttribute(
      'data-mt-theme',
      'paper',
    )
  })

  it('renders into a custom container', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    render(
      <MotetPortal container={container}>
        <span>overlay</span>
      </MotetPortal>,
    )
    await waitFor(() => expect(container).toHaveTextContent('overlay'))
  })

  it('renders nothing during server render', () => {
    expect(
      renderToString(
        <MotetPortal>
          <span>overlay</span>
        </MotetPortal>,
      ),
    ).toBe('')
  })
})
