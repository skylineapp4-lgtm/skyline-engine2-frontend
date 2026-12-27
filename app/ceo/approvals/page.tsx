'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Check, ShieldCheck, X } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import { Badge, Btn, Card, CardHeader, Empty, ErrorBox, Field, Input, Loading, Notice, PageHeader, StatusPill, Textarea } from '@/components/ui-kit'

export default function ApprovalsPage() {
  const { data, error, isLoading, mutate } = useApi<{ approvals: any[] }>('/approvals', {}, 15_000)
  const [amounts, setAmounts] = useState<Record<string, string>>({})
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  const decide = async (approval: any, decision: 'approved' | 'rejected') => {
    setBusyId(approval._id)
    try {
      const body: any = { decision }
      if (decision === 'rejected') body.reason = reasons[approval._id] ?? ''
      if (approval.type === 'custom_quote' && decision === 'approved') {
        const major = Number(amounts[approval._id])
        if (!Number.isFinite(major) || major <= 0) {
          toast.error('Enter the approved quote amount in major units (e.g. 799)')
          setBusyId(null)
          return
        }
        body.approvedAmountMinor = Math.round(major * 100)
      }
      await api(`/approvals/${approval._id}/decide`, { method: 'POST', body })
      toast.success(decision === 'approved' ? 'Request approved' : 'Request rejected')
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  if (isLoading && !data) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  const pending = (data?.approvals ?? []).filter((a) => a.status === 'pending')
  const decided = (data?.approvals ?? []).filter((a) => a.status !== 'pending')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Approvals"
        description="Custom quotes, discounts, refunds and other sensitive requests wait here. Agents cannot approve their own work — only you can."
      />
      <Notice tone="neutral">
        <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4" /> Approving a custom quote publishes a priced offer to the customer conversation immediately and unlocks order creation on acceptance.</span>
      </Notice>

      <div className="space-y-3">
        {pending.length === 0 ? (
          <Card><Empty title="No pending approvals">When an agent needs your authority, the request appears here with full context.</Empty></Card>
        ) : (
          pending.map((a) => (
            <Card key={a._id}>
              <CardHeader
                eyebrow={`${a.type.replace(/_/g, ' ')} · requested by ${a.requestedBy}`}
                title={a.title}
                description={a.reason}
                action={<Badge tone="warn">pending</Badge>}
              />
              <div className="space-y-4 px-4 py-4 sm:px-5">
                {a.payload?.companyCount ? (
                  <div className="grid gap-2 text-[13px] sm:grid-cols-3">
                    <div className="rounded-lg border border-border bg-muted/50 p-2.5"><p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Companies</p><p className="mt-0.5 font-medium">{a.payload.companyCount}</p></div>
                    <div className="rounded-lg border border-border bg-muted/50 p-2.5 sm:col-span-2"><p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Scope</p><p className="mt-0.5">{a.payload.scope || '—'}</p></div>
                  </div>
                ) : null}
                {a.financialEffect?.amountMinor != null ? <p className="text-[13px] text-muted-foreground">Financial effect: {formatMoney(a.financialEffect.amountMinor, a.financialEffect.currency ?? 'USD')}</p> : null}
                {a.relatedType === 'deal' && a.relatedId ? <p className="text-[12.5px]"><Link href="/ceo/deals" className="text-brand hover:underline">View deals</Link></p> : null}

                {a.type === 'custom_quote' ? (
                  <Field label="Approved price (major units)" hint={`Currency ${a.payload?.currency ?? 'USD'}. This amount is what the customer will be offered.`} required>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={amounts[a._id] ?? ''}
                      onChange={(e) => setAmounts((prev) => ({ ...prev, [a._id]: e.target.value }))}
                      placeholder="799"
                      className="max-w-[200px] font-mono"
                    />
                  </Field>
                ) : null}
                <Field label="Reason / note" hint="Required when rejecting.">
                  <Textarea value={reasons[a._id] ?? ''} onChange={(e) => setReasons((prev) => ({ ...prev, [a._id]: e.target.value }))} rows={2} placeholder="Explain the decision for the audit record" />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Btn size="sm" loading={busyId === a._id} onClick={() => decide(a, 'approved')}><Check className="size-4" /> Approve</Btn>
                  <Btn size="sm" variant="outline" loading={busyId === a._id} onClick={() => decide(a, 'rejected')}><X className="size-4" /> Reject</Btn>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {decided.length > 0 ? (
        <Card>
          <CardHeader eyebrow="History" title="Decided requests" />
          <ul className="divide-y divide-border">
            {decided.map((a) => (
              <li key={a._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium text-foreground">{a.title}</p>
                  <p className="text-[12px] text-muted-foreground">{a.decidedBy} · {a.decidedAt ? new Date(a.decidedAt).toLocaleString() : '—'}{a.decisionReason ? ` · ${a.decisionReason}` : ''}</p>
                </div>
                <StatusPill status={a.status} />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  )
}
