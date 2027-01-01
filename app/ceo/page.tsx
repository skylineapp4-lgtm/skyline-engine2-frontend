'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { ArrowRight, Bot, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import {
  Badge,
  Btn,
  Card,
  CardHeader,
  Empty,
  ErrorBox,
  Loading,
  Notice,
  PageHeader,
  Stat,
  StatusPill,
  Table,
  Td,
  Th,
  cn,
  statusTone,
} from '@/components/ui-kit'

function timeAgo(ts: string | null | undefined): string {
  if (!ts) return '—'
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const h = Math.floor(mins / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function CeoOverviewPage() {
  const { data, error, isLoading, mutate } = useApi<any>('/dashboard', {}, 15_000)
  const [brief, setBrief] = useState<any | null>(null)
  const [briefBusy, setBriefBusy] = useState(false)
  const [triaging, setTriaging] = useState(false)

  const askManager = async () => {
    setBriefBusy(true)
    try {
      const result = await api('/manager/brief', { method: 'POST', body: {} })
      setBrief(result.brief)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBriefBusy(false)
    }
  }

  const triage = async () => {
    setTriaging(true)
    try {
      const result = await api('/manager/triage', { method: 'POST', body: {} })
      toast.success(`Triage: ${result.assigned} assigned, ${result.escalated} escalated`)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setTriaging(false)
    }
  }

  if (isLoading && !data) return <Loading label="Loading operations overview" />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  if (!data) return null

  const m = data.metrics
  const payments = (m.paymentsByCurrency ?? []) as { _id: string; totalMinor: number; count: number }[]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operations overview"
        description="Live state of the autonomous business: pipeline, payments, fulfilment, support and agent readiness."
        action={
          <>
            <Btn variant="outline" size="sm" onClick={() => mutate()}><RefreshCw className="size-3.5" /> Refresh</Btn>
            <Btn variant="outline" size="sm" onClick={triage} loading={triaging}>Triage support queue</Btn>
            <Btn size="sm" onClick={askManager} loading={briefBusy}><Sparkles className="size-3.5" /> Ask Central AI Manager</Btn>
          </>
        }
      />

      {data.mode === 'test' ? (
        <Notice tone="warn">
          <strong>Test mode.</strong> Payments use Paystack test keys, outbound email is restricted to the allowlist, and order
          preparation / report delivery are paused. Live activation requires every checklist item in Settings.
        </Notice>
      ) : null}

      {brief ? (
        <Card>
          <CardHeader
            eyebrow="Central AI Manager brief"
            title={brief.summary || 'Operational brief'}
            action={<Btn variant="ghost" size="xs" onClick={() => setBrief(null)}>Dismiss</Btn>}
          />
          <div className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-3">
            <div>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Priorities</p>
              {brief.priorities?.length ? (
                <ul className="space-y-1.5 text-[13px] leading-5">
                  {brief.priorities.map((p: any, i: number) => (
                    <li key={i}><span className="font-medium text-foreground">{p.title}</span>{p.detail ? <span className="text-muted-foreground"> — {p.detail}</span> : null}{p.owner ? <span className="text-muted-foreground"> ({p.owner})</span> : null}</li>
                  ))}
                </ul>
              ) : <p className="text-[13px] text-muted-foreground">None raised.</p>}
            </div>
            <div>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Risks</p>
              {brief.risks?.length ? (
                <ul className="space-y-1.5 text-[13px] leading-5">
                  {brief.risks.map((r: any, i: number) => (
                    <li key={i}><Badge tone={statusTone(r.severity)}>{r.severity}</Badge> <span className="font-medium text-foreground">{r.title}</span>{r.detail ? <span className="text-muted-foreground"> — {r.detail}</span> : null}</li>
                  ))}
                </ul>
              ) : <p className="text-[13px] text-muted-foreground">No risks detected.</p>}
            </div>
            <div>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Recommendations</p>
              {brief.recommendations?.length ? (
                <ul className="list-disc space-y-1 pl-4 text-[13px] leading-5 text-foreground">
                  {brief.recommendations.map((r: string, i: number) => <li key={i}>{r}</li>)}
                </ul>
              ) : <p className="text-[13px] text-muted-foreground">Nothing to add.</p>}
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active orders" value={m.activeOrders} hint={`${m.pendingPaymentOrders} awaiting payment · ${m.deliveredOrders} delivered`} tone="brand" />
        <Stat
          label="Verified payments"
          value={payments.length ? formatMoney(payments[0].totalMinor, payments[0]._id) : formatMoney(0, 'USD')}
          hint={payments.length > 1 ? payments.map((p) => `${formatMoney(p.totalMinor, p._id)} ${p._id}`).join(' · ') : `${payments.reduce((s, p) => s + p.count, 0)} payment(s) verified`}
          tone="ok"
        />
        <Stat label="Support cases open" value={m.openCases} hint={`${m.unassignedCases} unassigned`} tone={m.unassignedCases > 0 ? 'warn' : 'neutral'} />
        <Stat label="Prospects qualified" value={m.prospectsQualified} hint={`${m.prospectsNeedingContact} need contact details · ${m.prospectsContacted} contacted`} tone="navy" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pending approvals" value={m.pendingApprovals} hint="Custom quotes & exceptions" tone={m.pendingApprovals ? 'warn' : 'neutral'} />
        <Stat label="Queue backlog" value={m.queueBacklog} hint={`${m.deadJobs} dead job(s)`} tone={m.deadJobs ? 'danger' : 'neutral'} />
        <Stat label="Agents ready" value={`${m.agentsReady}/${m.agentsTotal}`} tone={m.agentsReady === m.agentsTotal ? 'ok' : 'warn'} hint={data.aiOperationsPaused ? 'AI operations paused' : 'Autonomy live'} />
        <Stat label="Customers" value={m.customers} hint={`Worker ${data.workerHeartbeat ? timeAgo(data.workerHeartbeat) : 'never seen'}`} tone="neutral" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader
              eyebrow="Fulfilment"
              title="Recent orders"
              action={<Link href="/ceo/orders" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">All orders <ArrowRight className="size-3.5" /></Link>}
            />
            {data.recentOrders?.length ? (
              <Table>
                <thead><tr><Th>Order</Th><Th>Status</Th><Th className="text-right">Amount</Th><Th /></tr></thead>
                <tbody>
                  {data.recentOrders.map((o: any) => (
                    <tr key={o.id} className="hover:bg-muted/40">
                      <Td><Link href={`/ceo/orders/${o.id}`} className="font-mono text-[12.5px] font-medium text-brand hover:underline">{o.orderNumber}</Link></Td>
                      <Td><StatusPill status={o.status} /></Td>
                      <Td className="text-right font-mono text-[12.5px]">{formatMoney(o.amountMinor, o.currency)}</Td>
                      <Td className="text-right text-[11.5px] text-muted-foreground">{timeAgo(o.updatedAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : <Empty title="No orders yet">Accepted offers become orders here once the customer agrees to an approved price.</Empty>}
          </Card>

          <Card>
            <CardHeader
              eyebrow="Service"
              title="Support cases"
              action={<Link href="/ceo/support" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">All cases <ArrowRight className="size-3.5" /></Link>}
            />
            {data.recentCases?.length ? (
              <Table>
                <thead><tr><Th>Case</Th><Th>Priority</Th><Th>Status</Th><Th>Assigned</Th></tr></thead>
                <tbody>
                  {data.recentCases.map((c: any) => (
                    <tr key={c.id} className="hover:bg-muted/40">
                      <Td><Link href={`/ceo/support/${c.id}`} className="block max-w-[260px] truncate text-[13px] font-medium text-brand hover:underline">{c.caseNumber} · {c.title}</Link></Td>
                      <Td><Badge tone={statusTone(c.priority)}>{c.priority}</Badge></Td>
                      <Td><StatusPill status={c.status} /></Td>
                      <Td className="text-[12.5px] text-muted-foreground">{c.assignedToName ?? 'Unassigned'}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : <Empty title="No support cases">Complaints, payment exceptions and delivery issues are routed here automatically.</Empty>}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Autonomy" title="AI agents" action={<Link href="/ceo/agents" className="text-[12.5px] font-medium text-brand hover:underline">Open command centre</Link>} />
            <ul className="divide-y divide-border">
              {data.agents.map((a: any) => (
                <li key={a.key} className="flex items-start justify-between gap-3 px-4 py-2.5 sm:px-5">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <Bot className={cn('mt-0.5 size-4 shrink-0', a.ready ? 'text-brand' : 'text-signal')} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-foreground">{a.name}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">
                        {a.ready ? `Ready · last run ${timeAgo(a.lastRunAt)}` : a.reasons?.join('; ')}
                      </p>
                    </div>
                  </div>
                  <Badge tone={a.ready ? 'ok' : 'warn'}>{a.ready ? 'ready' : a.status}</Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader eyebrow="Approvals" title="Waiting on you" action={<Link href="/ceo/approvals" className="text-[12.5px] font-medium text-brand hover:underline">Review all</Link>} />
            {data.pendingApprovalList?.length ? (
              <ul className="divide-y divide-border">
                {data.pendingApprovalList.map((a: any) => (
                  <li key={a.id} className="px-4 py-2.5 sm:px-5">
                    <p className="text-[13px] font-medium text-foreground">{a.title}</p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">{a.type.replace(/_/g, ' ')} · {timeAgo(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : <Empty title="Nothing waiting">Custom quotes and exceptions will queue here for your decision.</Empty>}
          </Card>

          <Card>
            <CardHeader eyebrow="Audit" title="Recent activity" />
            {data.recentActivity?.length ? (
              <ul className="divide-y divide-border">
                {data.recentActivity.map((a: any) => (
                  <li key={a.id} className="px-4 py-2 sm:px-5">
                    <p className="text-[12.5px] leading-5 text-foreground">{a.summary || a.action}</p>
                    <p className="font-mono text-[10.5px] text-muted-foreground">{a.actorName || 'system'} · {timeAgo(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : <Empty title="No activity yet" />}
          </Card>
        </div>
      </div>

      {m.deadJobs > 0 ? (
        <Notice tone="danger">
          <span className="inline-flex flex-wrap items-center gap-2">
            <ShieldAlert className="size-4" /> {m.deadJobs} background job(s) failed permanently and need attention.
            <Link href="/ceo/system" className="font-medium underline">Open system health</Link>
          </span>
        </Notice>
      ) : null}
    </div>
  )
}
