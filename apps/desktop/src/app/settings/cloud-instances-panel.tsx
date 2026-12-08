import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cloudRestError } from '@/lib/cloud-machines-client'
import { Loader2 } from '@/lib/icons'

import { useCloudMachinesCopy } from './cloud-machines-copy'
import { machineStatusKind, machineStatusLabel, STATUS_TONE } from './cloud-machines-state'
import { ListRow, Pill } from './primitives'
import { SettingsCard } from './settings-card'

/** One of the signed-in user's agents, as `/api/cloud/instances` lists it. */
export interface CloudInstance {
  id: string
  name: string
  status: string
  isSleeping: boolean | null
  url: null | string
  self: boolean
}

type Load = { state: 'error'; signIn: boolean } | { state: 'loading' } | { instances: CloudInstance[]; state: 'ready' }

/**
 * The Hermes Cloud view on a Hermes Cloud machine: the agents of the person signed in to this
 * Webapp, read with their own Nous sign-in (the gateway's `/api/cloud/instances`). Opening one takes
 * the browser to that agent, where Nous Portal signs them in; nothing is relayed through this one.
 */
export function CloudInstancesPanel() {
  const copy = useCloudMachinesCopy()
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    setLoad({ state: 'loading' })
    window.hermesDesktop
      .api<{ instances: CloudInstance[] }>({ path: '/api/cloud/instances', timeoutMs: 15_000 })
      .then(body => live && setLoad({ instances: body.instances, state: 'ready' }))
      .catch((error: unknown) => {
        const { code } = cloudRestError(error)
        live && setLoad({ signIn: code === 'portal_signin_required' || code === 'insufficient_scope', state: 'error' })
      })

    return () => void (live = false)
  }, [attempt])

  if (load.state === 'loading') {
    return (
      <SettingsCard>
        <ListRow description={<Loader2 className="size-4 animate-spin" />} title={copy.loading} />
      </SettingsCard>
    )
  }

  if (load.state === 'error') {
    return (
      <SettingsCard>
        <ListRow
          action={
            <Button onClick={() => setAttempt(n => n + 1)} variant="outline">
              {copy.retry}
            </Button>
          }
          description={load.signIn ? copy.page.signInDesc : undefined}
          title={copy.loadFailed}
        />
      </SettingsCard>
    )
  }

  return (
    <SettingsCard>
      {load.instances.map(instance => {
        const kind = machineStatusKind(instance)

        return (
          <ListRow
            action={
              instance.self ? (
                <Pill tone="primary">{copy.page.thisDevice}</Pill>
              ) : instance.url ? (
                <Button asChild variant="outline">
                  <a href={instance.url}>{copy.page.useMachine}</a>
                </Button>
              ) : null
            }
            description={<Pill tone={STATUS_TONE[kind]}>{machineStatusLabel(instance, copy)}</Pill>}
            key={instance.id}
            title={instance.name}
          />
        )
      })}
    </SettingsCard>
  )
}
