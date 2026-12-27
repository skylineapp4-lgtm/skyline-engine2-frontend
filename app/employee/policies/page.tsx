'use client'

import { useState } from 'react'
import { errorMessage, useApi } from '@/lib/api'
import { Badge, Card, CardHeader, Empty, ErrorBox, Loading, PageHeader, Tabs } from '@/components/ui-kit'

export default function EmployeePoliciesPage() {
  const [tab, setTab] = useState('policies')
  const { data: polData, error: polErr, isLoading: polLoading } = useApi<{ policies: any[] }>('/policies')
  const { data: memData, error: memErr, isLoading: memLoading } = useApi<{ records: any[] }>('/memory')

  const activePolicies = (polData?.policies ?? []).filter((p: any) => p.status === 'active')

  return (
    <div className="space-y-5">
      <PageHeader title="Policies & notices" description="The active policies every agent follows, plus the approved business facts they use for context." />
      <Tabs tabs={[{ key: 'policies', label: 'Policies' }, { key: 'memory', label: 'Business facts' }]} value={tab} onChange={setTab} />
      {tab === 'policies' ? (
        polErr ? <ErrorBox>{errorMessage(polErr)}</ErrorBox> : polLoading && !polData ? <Loading /> : (
          <div className="space-y-4">
            {activePolicies.length === 0 ? <Card><Empty title="No active policies" /></Card> : activePolicies.map((p: any) => (
              <Card key={`${p.key}-${p.version}`}>
                <CardHeader eyebrow={`${p.key} · v${p.version}`} title={p.title} description={`Effective ${new Date(p.effectiveAt).toLocaleString()}`} action={<Badge tone="ok">active</Badge>} />
                <div className="px-4 py-4 sm:px-5"><p className="whitespace-pre-wrap text-[13px] leading-6 text-foreground">{p.content}</p></div>
              </Card>
            ))}
          </div>
        )
      ) : (
        memErr ? <ErrorBox>{errorMessage(memErr)}</ErrorBox> : memLoading && !memData ? <Loading /> : !memData?.records?.length ? (
          <Card><Empty title="No business facts published yet">The CEO can add verified facts here for all agents and staff.</Empty></Card>
        ) : (
          <Card>
            <ul className="divide-y divide-border">
              {memData.records.map((r: any) => (
                <li key={r._id} className="px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2"><Badge tone="navy">{r.layer}</Badge><Badge tone={r.type === 'verified_fact' || r.type === 'human_policy' ? 'ok' : 'neutral'}>{r.type.replace(/_/g, ' ')}</Badge><span className="ml-auto text-[11px] text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</span></div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-5 text-foreground">{r.content}</p>
                  {r.source ? <p className="mt-1 text-[11.5px] text-muted-foreground">Source: {r.source}</p> : null}
                </li>
              ))}
            </ul>
          </Card>
        )
      )}
    </div>
  )
}
