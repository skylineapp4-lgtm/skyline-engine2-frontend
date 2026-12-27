'use client'

import { useState } from 'react'
import Link from 'next/link'
import { errorMessage, useApi } from '@/lib/api'
import { Badge, Card, Empty, ErrorBox, Loading, PageHeader, StatusPill, Table, Tabs, Td, Th, statusTone } from '@/components/ui-kit'

const TABS = [
  { key: '', label: 'All' },
  { key: 'assigned', label: 'New' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'waiting_for_customer', label: 'Waiting on customer' },
  { key: 'waiting_for_internal_action', label: 'Waiting internal' },
  { key: 'escalated', label: 'Escalated' },
  { key: 'resolved', label: 'Resolved' },
]

export default function EmployeeCasesPage() {
  const [status, setStatus] = useState('')
  const { data, error, isLoading } = useApi<{ cases: any[] }>(`/support-cases${status ? `?status=${status}` : ''}`, {}, 12_000)

  return (
    <div className="space-y-5">
      <PageHeader title="My cases" description="Only cases assigned to you appear here. Each case shows the customer data you need to resolve it — nothing more." />
      <Tabs tabs={TABS} value={status} onChange={setStatus} />
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading && !data ? <Loading /> : !data?.cases?.length ? (
          <Empty title="No cases here">When the Central AI Manager assigns you a case, it appears here with a notification.</Empty>
        ) : (
          <Table>
            <thead><tr><Th>Case</Th><Th>Priority</Th><Th>Status</Th><Th>Last progress</Th></tr></thead>
            <tbody>
              {data.cases.map((c) => (
                <tr key={c.id} className="hover:bg-muted/30">
                  <Td>
                    <Link href={`/employee/cases/${c.id}`} className="block max-w-[360px] truncate text-[13.5px] font-medium text-brand hover:underline">{c.caseNumber} · {c.title}</Link>
                    <p className="text-[11.5px] text-muted-foreground">{c.customerName ?? 'No customer linked'} · {c.category.replace(/_/g, ' ')}</p>
                  </Td>
                  <Td><Badge tone={statusTone(c.priority)}>{c.priority}</Badge></Td>
                  <Td><StatusPill status={c.status} />{c.reopenedCount > 0 ? <span className="ml-1 text-[11px] text-muted-foreground">×{c.reopenedCount}</span> : null}</Td>
                  <Td className="text-[12px] text-muted-foreground">{c.lastProgressAt ? new Date(c.lastProgressAt).toLocaleString() : '—'}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
