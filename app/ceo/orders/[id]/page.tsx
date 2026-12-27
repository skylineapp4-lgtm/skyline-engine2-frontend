'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import { Copy, ExternalLink, RefreshCw, Send, Undo2 } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import {
  Badge,
  Btn,
  Card,
  CardHeader,
  Empty,
  ErrorBox,
  KeyVal,
  Loading,
  Notice,
  PageHeader,
  StatusPill,
  cn,
  statusTone,
} from '@/components/ui-kit'

function fmtDate(ts: string | null | undefined): string {
  return ts ? new Date(ts).toLocaleString() : '—'
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { data: order, error, isLoading, mutate } = useApi<any>(`/orders/${id}`, {}, 8_000)
  const [busy, setBusy] = useState<string | null>(null)
  const [link, setLink] = useState<string | null>(null)

  const act = async (key: string, path: string, successMessage: string, body: any = {}) => {
    setBusy(key)
    try {
      const result = await api(path, { method: 'POST', body })
      toast.success(successMessage)
      if (result?.authorizationUrl) setLink(result.authorizationUrl)
      mutate()
      return result
    } catch (err) {
      toast.error(errorMessage(err))
      return null
    } finally {
      setBusy(null)
    }
  }

  const reconcile = async (attemptId: string) => {
    setBusy(`rec-${attemptId}`)
    try {
      const result = await api(`/payments/attempts/${attemptId}/reconcile`, { method: 'POST', body: {} })
      const outcome = result.outcome
      if (outcome.status === 'verified') toast.success('Payment verified — order updated')
      else toast.warning(`Verification result: ${outcome.status.replace(/_/g, ' ')}${outcome.reason ? ` — ${outcome.reason}` : ''}`)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied')
    } catch {
      toast.error('Copy failed')
    }
  }

  if (isLoading && !order) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  if (!order) return null

  const activeAttempt = (order.attempts ?? []).find((a: any) => ['initialized', 'pending'].includes(a.status))
  const retryable = ['paid', 'in_preparation', 'research_completed', 'report_ready', 'needs_review'].includes(order.status)
  const canResend = ['report_ready', 'delivered', 'needs_review'].includes(order.status) && order.report?.status === 'quality_passed'

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusPill status={order.status} />
            <span>{order.customer?.name}</span>
            <span className="font-mono text-[12px]">{formatMoney(order.packageSnapshot?.amountMinor, order.packageSnapshot?.currency)}</span>
          </span>
        }
        action={
          <>
            {order.status === 'pending_payment' ? (
              <Btn size="sm" onClick={() => act('link', `/orders/${id}/payment-link`, 'Payment link ready')} loading={busy === 'link'}><Send className="size-3.5" /> {activeAttempt ? 'Resend payment link' : 'Create payment link'}</Btn>
            ) : null}
            {retryable ? (
              <Btn size="sm" variant="outline" onClick={() => act('retry', `/orders/${id}/retry`, 'Workflow step queued')} loading={busy === 'retry'}><RefreshCw className="size-3.5" /> Retry workflow</Btn>
            ) : null}
            {canResend ? (
              <Btn size="sm" variant="outline" onClick={() => act('resend', `/orders/${id}/resend`, 'Delivery queued')} loading={busy === 'resend'}><Send className="size-3.5" /> Resend delivery</Btn>
            ) : null}
            {order.status === 'pending_payment' ? (
              <Btn size="sm" variant="ghost" onClick={() => act('cancel', `/orders/${id}/cancel`, 'Order cancelled')} loading={busy === 'cancel'}><Undo2 className="size-3.5" /> Cancel</Btn>
            ) : null}
          </>
        }
      />
      <p className="-mt-2 text-[12.5px]"><Link href="/ceo/orders" className="text-muted-foreground hover:text-foreground">← All orders</Link></p>

      {link || activeAttempt?.authorizationUrl ? (
        <Notice tone="brand">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Secure payment link:</span>
            <a href={link ?? activeAttempt.authorizationUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-[12px] underline">{link ?? activeAttempt.authorizationUrl}</a>
            <button onClick={() => copy(link ?? activeAttempt.authorizationUrl)} className="inline-flex items-center gap-1 rounded border border-brand/30 px-1.5 py-0.5 text-[11px] hover:bg-brand-soft"><Copy className="size-3" /> Copy</button>
          </div>
        </Notice>
      ) : null}

      {order.status === 'needs_review' ? <ErrorBox><strong>Needs review:</strong> {order.reviewReason ?? 'Preparation stopped. Check the sections below, fix the cause, then retry the workflow.'}</ErrorBox> : null}
      {order.delayReason && order.status !== 'needs_review' ? <Notice tone="warn">{order.delayReason}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Progress" title="Timeline" />
            <ol className="px-4 py-4 sm:px-5">
              {(order.timeline ?? []).map((t: any, i: number) => (
                <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                  <span className={cn('mt-1 size-2.5 shrink-0 rounded-full', i === order.timeline.length - 1 ? 'bg-brand ring-4 ring-brand/15' : 'bg-border')} />
                  <div>
                    <p className="text-[13px] font-medium text-foreground">{t.status.replace(/_/g, ' ')} <span className="ml-1 font-normal text-muted-foreground">· {fmtDate(t.at)}</span></p>
                    {t.note ? <p className="text-[12.5px] text-muted-foreground">{t.note}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <CardHeader eyebrow="Gateway" title="Payments & attempts" description="Nothing here is trusted until re-verified with Paystack against reference, amount, currency and order metadata." />
            {order.payments?.length ? (
              <ul className="divide-y divide-border">
                {order.payments.map((p: any) => (
                  <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
                    <div>
                      <p className="font-mono text-[12.5px] text-foreground">{p.reference}</p>
                      <p className="text-[11.5px] text-muted-foreground">Verified {fmtDate(p.verifiedAt)} · {p.verificationSource} · txn {p.providerTransactionId}</p>
                    </div>
                    <div className="flex items-center gap-2"><Badge tone="ok">{p.mode}</Badge><span className="font-mono text-[12.5px]">{formatMoney(p.amountMinor, p.currency)}</span></div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No verified payment yet">A payment is recorded only after provider verification succeeds.</Empty>
            )}
            {order.attempts?.length ? (
              <ul className="divide-y divide-border border-t border-border">
                {order.attempts.map((a: any) => (
                  <li key={a._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
                    <div className="min-w-0">
                      <p className="font-mono text-[12.5px] text-foreground">{a.reference} <StatusPill status={a.status} /></p>
                      <p className="text-[11.5px] text-muted-foreground">Initialized {fmtDate(a.initializedAt)} · {a.mode} mode{a.failureReason ? ` · ${a.failureReason}` : ''}{a.mismatchDetails ? ` · provider ${a.mismatchDetails.providerAmountMinor} ${a.mismatchDetails.providerCurrency}` : ''}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {a.authorizationUrl ? <a href={a.authorizationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-brand hover:underline"><ExternalLink className="size-3.5" /> Pay</a> : null}
                      {['initialized', 'pending'].includes(a.status) ? (
                        <Btn size="xs" variant="outline" onClick={() => reconcile(a._id)} loading={busy === `rec-${a._id}`}>Check payment</Btn>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>

          <Card>
            <CardHeader
              eyebrow="Engine 3"
              title="Research"
              action={order.researchJob ? <StatusPill status={order.researchJob.status} /> : undefined}
            />
            {!order.researchJob ? (
              <Empty title="Research not started">In test mode preparation is paused; in live mode it starts automatically after verified payment.</Empty>
            ) : (
              <div className="space-y-3 px-4 py-4 sm:px-5">
                <dl>
                  <KeyVal label="Engine job">{order.researchJob.engine3JobId ?? '—'}</KeyVal>
                  <KeyVal label="Attempts / polls">{order.researchJob.attempts} / {order.researchJob.pollCount}</KeyVal>
                  <KeyVal label="Validation">
                    {order.researchJob.validation ? (
                      <span className="flex flex-wrap gap-1.5">
                        {order.researchJob.validation.checks.map((c: any) => (
                          <Badge key={c.id} tone={c.passed ? 'ok' : 'danger'} title={c.detail}>{c.id.replace(/_/g, ' ')}</Badge>
                        ))}
                      </span>
                    ) : '—'}
                  </KeyVal>
                  {order.researchJob.error ? <KeyVal label="Error"><span className="text-danger">{order.researchJob.error}</span></KeyVal> : null}
                </dl>
                {order.researchJob.result?.companies?.length ? (
                  <div>
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Companies returned ({order.researchJob.result.companyCount})</p>
                    <ul className="grid gap-1 sm:grid-cols-2">
                      {order.researchJob.result.companies.slice(0, 12).map((c: any, i: number) => (
                        <li key={i} className="rounded border border-border px-2 py-1 text-[12px]"><span className="font-medium">{c.name}</span> <span className="text-muted-foreground">· {c.website ?? '—'}</span></li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader eyebrow="Engine 4" title="Report" action={order.report ? <StatusPill status={order.report.status} /> : undefined} />
            {!order.report ? (
              <Empty title="No report yet">The report is requested only after research passes its quality gate.</Empty>
            ) : (
              <div className="space-y-3 px-4 py-5 sm:px-5">
                <dl>
                  <KeyVal label="Engine job">{order.report.engine4ReportId ?? '—'}</KeyVal>
                  <KeyVal label="File">{order.report.artifact?.fileName ?? '—'}</KeyVal>
                  <KeyVal label="Size">{order.report.artifact?.sizeBytes ? `${(order.report.artifact.sizeBytes / 1024).toFixed(1)} KB` : '—'}</KeyVal>
                  <KeyVal label="SHA-256"><span className="break-all font-mono text-[11px]">{order.report.artifact?.sha256 ?? '—'}</span></KeyVal>
                  <KeyVal label="Quality">
                    {order.report.quality?.checks ? (
                      <span className="flex flex-wrap gap-1.5">
                        {order.report.quality.checks.map((c: any) => <Badge key={c.id} tone={c.passed ? 'ok' : 'danger'} title={c.detail}>{c.id.replace(/_/g, ' ')}</Badge>)}
                      </span>
                    ) : '—'}
                  </KeyVal>
                  {order.report.error ? <KeyVal label="Error"><span className="text-danger">{order.report.error}</span></KeyVal> : null}
                </dl>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader eyebrow="Delivery" title="Deliveries" />
            {order.deliveries?.length ? (
              <ul className="divide-y divide-border">
                {order.deliveries.map((d: any) => (
                  <li key={d._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
                    <div>
                      <p className="text-[13px] text-foreground">{d.to || '—'} <span className="text-muted-foreground">· {d.type}</span></p>
                      <p className="text-[11.5px] text-muted-foreground">{fmtDate(d.sentAt ?? d.createdAt)} · {d.triggeredBy}{d.error ? ` · ${d.error}` : ''}</p>
                    </div>
                    <StatusPill status={d.status} />
                  </li>
                ))}
              </ul>
            ) : <Empty title="Nothing delivered yet" />}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Order" title="Details" />
            <div className="px-4 py-4 sm:px-5">
              <dl>
                <KeyVal label="Customer"><Link href="/ceo/customers" className="text-brand hover:underline">{order.customer?.name}</Link><br /><span className="font-mono text-[12px] text-muted-foreground">{order.customer?.email}</span></KeyVal>
                <KeyVal label="Package">{order.packageSnapshot?.name}</KeyVal>
                <KeyVal label="Companies">{order.packageSnapshot?.companyCount}</KeyVal>
                <KeyVal label="Amount">{order.packageSnapshot ? formatMoney(order.packageSnapshot.amountMinor, order.packageSnapshot.currency) : '—'}</KeyVal>
                <KeyVal label="Created">{fmtDate(order.createdAt)}</KeyVal>
                <KeyVal label="Delivery target">{fmtDate(order.dueAt)}</KeyVal>
                <KeyVal label="Delivered">{fmtDate(order.deliveredAt)}</KeyVal>
                <KeyVal label="Terms">{order.packageSnapshot?.terms || '—'}</KeyVal>
                <KeyVal label="Requirements">{[order.requirements?.industries?.join(', '), order.requirements?.geographies?.join(', ')].filter(Boolean).join(' · ') || '—'}</KeyVal>
                {order.requirements?.targetProfile ? <KeyVal label="Profile">{order.requirements.targetProfile}</KeyVal> : null}
                {order.requirements?.scope ? <KeyVal label="Scope">{order.requirements.scope}</KeyVal> : null}
              </dl>
            </div>
          </Card>

          {order.cases?.length ? (
            <Card>
              <CardHeader eyebrow="Service" title="Linked support cases" />
              <ul className="divide-y divide-border">
                {order.cases.map((c: any) => (
                  <li key={c._id} className="flex items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
                    <Link href={`/ceo/support/${c._id}`} className="truncate text-[12.5px] font-medium text-brand hover:underline">{c.caseNumber} · {c.title}</Link>
                    <StatusPill status={c.status} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Notice tone="neutral">
            Order preparation runs on the worker once payment is verified and the deployment is live. The AI never accepts payments or changes the price.
          </Notice>
        </div>
      </div>
    </div>
  )
}
