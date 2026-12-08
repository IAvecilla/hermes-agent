// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { HermesApiRequest } from '@/global'

import { type CloudInstance, CloudInstancesPanel } from './cloud-instances-panel'
import { cloudMachinesCopy } from './cloud-machines-copy'

const copy = cloudMachinesCopy('en')

function install(api: (request: HermesApiRequest) => Promise<unknown>) {
  Object.defineProperty(window, 'hermesDesktop', { configurable: true, value: { api } })
}

afterEach(() => cleanup())

describe('CloudInstancesPanel', () => {
  it("lists the signed-in user's agents and opens another one in the browser", async () => {
    const instances: CloudInstance[] = [
      { id: 'm1', isSleeping: false, name: 'This one', self: true, status: 'RUNNING', url: 'https://one.example' },
      { id: 'm2', isSleeping: true, name: 'Other', self: false, status: 'RUNNING', url: 'https://two.example' }
    ]
    const api = vi.fn(async () => ({ instances }))
    install(api)

    await act(async () => {
      render(<CloudInstancesPanel />)
    })

    expect(api).toHaveBeenCalledWith(expect.objectContaining({ path: '/api/cloud/instances' }))
    expect(screen.getByText('This one')).toBeTruthy()
    expect(screen.getByText(copy.page.thisDevice)).toBeTruthy()
    expect(screen.getByText(copy.status.sleeping)).toBeTruthy()
    expect(screen.getByRole('link', { name: copy.page.useMachine }).getAttribute('href')).toBe('https://two.example')
  })

  it('asks to sign in when the gateway has no sign-in to read with, and tries again', async () => {
    const api = vi
      .fn()
      .mockRejectedValueOnce(new Error('409: {"detail":{"code":"portal_signin_required","message":"Sign in"}}'))
      .mockResolvedValueOnce({ instances: [] })
    install(api)

    await act(async () => {
      render(<CloudInstancesPanel />)
    })

    expect(screen.getByText(copy.loadFailed)).toBeTruthy()
    expect(screen.getByText(copy.page.signInDesc)).toBeTruthy()

    await act(async () => {
      fireEvent.click(screen.getByText(copy.retry))
    })

    expect(api).toHaveBeenCalledTimes(2)
    expect(screen.queryByText(copy.loadFailed)).toBeNull()
  })
})
