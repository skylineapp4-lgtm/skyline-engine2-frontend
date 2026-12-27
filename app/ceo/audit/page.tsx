'use client'

import { useState } from 'react'
import { Search } from 'lucide-react'
import { errorMessage, useApi } from '@/lib/api'
import { Badge, Card, Empty, ErrorBox, Input, Loading, Notice, PageHeader, Table, Td, Th } from '@/components/ui-kit'

export default function AuditPage() {
  const [action, setAction] = useState('')
  const { data, error, isLoading } = useApi<{ logs: any[] }>(`/audit?limit=150${action ? `&action=${encodeURIComponent(action)}` : ''}`, {}, 20_000)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit log"
        description="Append-only record of every user, agent, system and webhook action. Audit records cannot be edited or deleted."
        action={
          <div className="relative w-[240px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={action} onChange={(e) => setAction(e.target.value)} placeholder="Filter action prefix (e.g. payment)" className="pl-8 font-mono text-[12px]" />
          </div>
        }
      />
      <Notice tone="neutral">Examples: <span className="font-mono text-[11.5px]">payment, approval, auth, support_case, delivery, settings, job</span>. Metadata is redacted for secrets before storage.</Notice>
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading && !data ? <Loading /> : !data?.logs?.length ? <Empty title="No audit records match" /> : (
          <Table>
            <thead><tr><Th>When</Th><Th>Actor</Th><Th>Action</Th><Th>Summary</Th></tr></thead>
            <tbody>
              {data.logs.map((l: any) => (
                <tr key={l._id} className="align-top hover:bg-muted/30">
                  <Td className="whitespace-nowrap text-[12px] text-muted-foreground">{new Date(l.createdAt).toLocaleString()}</Td>
                  <Td className="whitespace-nowrap text-[12.5px]"><Badge tone="neutral">{l.actorType}</Badge> <span className="ml-1">{l.actorName || l.actorId || '—'}</span></Td>
                  <Td className="whitespace-nowrap font-mono text-[11.5px] text-brand">{l.action}</Td>
                  <Td className="max-w-[420px] text-[12.5px] text-foreground">{l.summary}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
