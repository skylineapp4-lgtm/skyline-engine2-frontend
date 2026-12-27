'use client'

import Link from 'next/link'
import { ArrowRight, BookOpen, LifeBuoy, MessageSquare, Wallet } from 'lucide-react'
import { errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import { Badge, Card, CardHeader, Empty, ErrorBox, Loading, PageHeader, Stat, StatusPill } from '@/components/ui-kit'

export default function EmployeeHomePage() {
  const { data, error, isLoading } = useApi<any>('/dashboard', {}, 15_000)
  if (isLoading && !data) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  if (!data) return null

  const counts = data.caseCounts ?? {}
  const open = Object.entries(counts).filter(([s]) => !['resolved', 'closed'].includes(s)).reduce((sum, [, n]) => sum + Number(n), 0)

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Welcome back${data.employeeCode ? `, ${data.employeeCode}` : ''}`}
        description="Your assigned support cases, unread updates, recorded work history and company notices."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Open cases" value={open} hint={`${counts.resolved ?? 0} resolved`} tone={open ? 'brand' : 'neutral'} />
        <Stat label="Unread notifications" value={data.unreadNotifications} tone={data.unreadNotifications ? 'warn' : 'neutral'} />
        <Stat label="Unread messages" value={data.unreadMessages} tone={data.unreadMessages ? 'warn' : 'neutral'} />
        <Stat label="Resolved total" value={counts.resolved ?? 0} hint={`${counts.closed ?? 0} closed`} tone="ok" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader
              eyebrow="Queue"
              title="My latest cases"
              action={<Link href="/employee/cases" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline"><LifeBuoy className="size-3.5" /> All cases <ArrowRight className="size-3.5" /></Link>}
            />
            {!data.myCases?.length ? (
              <Empty title="No cases assigned yet">The Central AI Manager assigns eligible cases automatically and notifies you. You will also see them here.</Empty>
            ) : (
              <ul className="divide-y divide-border">
                {data.myCases.map((c: any) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
                    <div className="min-w-0">
                      <Link href={`/employee/cases/${c.id}`} className="block truncate text-[13.5px] font-medium text-brand hover:underline">{c.caseNumber} · {c.title}</Link>
                      <p className="text-[11.5px] text-muted-foreground">{c.customerName ?? 'No customer linked'} · {c.category.replace(/_/g, ' ')} · last progress {c.lastProgressAt ? new Date(c.lastProgressAt).toLocaleString() : '—'}</p>
                    </div>
                    <div className="flex items-center gap-1.5"><Badge tone={c.priority === 'critical' || c.priority === 'high' ? 'danger' : 'neutral'}>{c.priority}</Badge><StatusPill status={c.status} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader eyebrow="Evidence" title="Recent work history" description="Every login, note, customer reply, resolution, reopen and escalation is recorded." />
            {!data.recentWork?.length ? <Empty title="No activity recorded yet" /> : (
              <ul className="divide-y divide-border">
                {data.recentWork.map((w: any) => (
                  <li key={w._id} className="px-4 py-2 sm:px-5">
                    <p className="text-[12.5px] text-foreground"><span className="font-mono text-[11px] text-brand">{w.type.replace(/_/g, ' ')}</span> · {w.summary}</p>
                    <p className="text-[11px] text-muted-foreground">{new Date(w.createdAt).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Company" title="Notices & policies" action={<Link href="/employee/policies" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline"><BookOpen className="size-3.5" /> Read</Link>} />
            <ul className="divide-y divide-border">
              {(data.policies ?? []).map((p: any) => (
                <li key={p.key} className="flex items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
                  <span className="text-[13px] text-foreground">{p.title}</span>
                  <Badge tone="neutral">v{p.version}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader eyebrow="Pay" title="Compensation" action={<Link href="/employee/compensation" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline"><Wallet className="size-3.5" /> Details</Link>} />
            {!data.compensationReports?.length ? <Empty title="No reports yet">Approved and draft reports appear here for your eyes only.</Empty> : (
              <ul className="divide-y divide-border">
                {data.compensationReports.map((r: any) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
                    <span className="text-[12.5px]">{new Date(r.periodStart).toLocaleDateString()} – {new Date(r.periodEnd).toLocaleDateString()}</span>
                    <span className="flex items-center gap-2"><span className="font-mono text-[12.5px]">{formatMoney(r.totalMinor, r.currency)}</span><StatusPill status={r.status} /></span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader eyebrow="Inbox" title="Talk to the CEO" />
            <div className="px-4 py-4 sm:px-5">
              <p className="text-[13px] leading-5 text-muted-foreground">Threads started by the CEO appear in Messages. Reply there — you can also ask the CEO to start a group for a case.</p>
              <Link href="/employee/messages" className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:underline"><MessageSquare className="size-4" /> Open messages</Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
