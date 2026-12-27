'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { errorMessage, useApi } from '@/lib/api'
import { Card, Empty, ErrorBox, Input, Loading, PageHeader, StatusPill, Table, Tabs, Td, Th } from '@/components/ui-kit'

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'waiting_us', label: 'Needs reply' },
  { key: 'waiting_customer', label: 'Waiting on customer' },
  { key: 'escalated', label: 'Escalated' },
  { key: 'closed', label: 'Closed' },
]

function timeAgo(ts: string | null): string {
  if (!ts) return '—'
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60_000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`
  return `${Math.floor(mins / 1440)}d ago`
}

export default function ConversationsPage() {
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const { data, error, isLoading } = useApi<{ conversations: any[] }>(
    `/conversations?${new URLSearchParams({ ...(status ? { status } : {}), ...(search ? { search } : {}) }).toString()}`,
    {},
    15_000,
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Conversations"
        description="Every email thread the Conversation and Sales agents handle. Open a thread to read the history, reply yourself, or watch the agent work."
      />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs tabs={STATUS_TABS} value={status} onChange={setStatus} />
        <div className="relative ml-auto w-full max-w-[240px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Email or subject" className="pl-8" />
        </div>
      </div>
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading && !data ? <Loading /> : !data?.conversations?.length ? (
          <Empty title="No conversations yet">When outreach is enabled, the Conversation Agent starts threads with qualified prospects here.</Empty>
        ) : (
          <Table>
            <thead><tr><Th>Thread</Th><Th>Customer</Th><Th>Status</Th><Th>Follow-ups</Th><Th>Last activity</Th></tr></thead>
            <tbody>
              {data.conversations.map((c: any) => (
                <tr key={c.id} className="hover:bg-muted/30">
                  <Td>
                    <Link href={`/ceo/conversations/${c.id}`} className="text-[13.5px] font-medium text-brand hover:underline">{c.subject || 'Conversation'}</Link>
                    <p className="max-w-[360px] truncate text-[12px] text-muted-foreground">{c.lastMessage?.bodyText || '—'}</p>
                  </Td>
                  <Td>
                    <p className="text-[13px] text-foreground">{c.customer?.name ?? c.participantName ?? '—'}</p>
                    <p className="font-mono text-[11.5px] text-muted-foreground">{c.participantEmail}</p>
                  </Td>
                  <Td><StatusPill status={c.status} /></Td>
                  <Td className="font-mono text-[12px]">{c.followUpCount}{c.followUpStopReason ? <span className="ml-1 text-[10.5px] text-muted-foreground">({c.followUpStopReason.replace(/_/g, ' ')})</span> : null}</Td>
                  <Td className="text-[12px] text-muted-foreground">{timeAgo(c.lastMessageAt ?? c.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
