'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { ExternalLink, RefreshCw, Search } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import {
  Badge,
  Btn,
  Card,
  Empty,
  ErrorBox,
  Input,
  Loading,
  Notice,
  PageHeader,
  StatusPill,
  Table,
  Tabs,
  Td,
  Th,
} from '@/components/ui-kit'

export default function PaymentsPage() {
  const [tab, setTab] = useState('payments')
  const { data, error, isLoading, mutate } = useApi<{ payments: any[]; attempts: any[] }>('/payments', {}, 12_000)
  const { data: hooks, mutate: mutateHooks } = useApi<{ events: any[] }>(tab === 'webhooks' ? '/webhooks/events' : null, {}, 15_000)
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const verify = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('verify')
    try {
      const result = await api('/payments/verify', { method: 'POST', body: { reference: reference.trim() } })
      const o = result.outcome
      if (o.status === 'verified') toast.success('Verified with Paystack — order updated')
      else if (o.status === 'mismatch') toast.error(`Mismatch: ${o.reason}`)
      else toast.warning(`Result: ${String(o.status).replace(/_/g, ' ')}${o.providerStatus ? ` (${o.providerStatus})` : ''}`)
      setReference('')
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const reconcile = async (id: string) => {
    setBusy(id)
    try {
      const result = await api(`/payments/attempts/${id}/reconcile`, { method: 'POST', body: {} })
      const o = result.outcome
      if (o.status === 'verified') toast.success('Payment verified')
      else toast.warning(`Result: ${String(o.status).replace(/_/g, ' ')}`)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const reconcileAll = async () => {
    setBusy('all')
    try {
      const result = await api('/payments/reconcile-all', { method: 'POST', body: {} })
      toast.success(`Reconciled ${result.checkedAttempts} attempt(s) · recovered ${result.recoveredOrders} order(s)`)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments"
        description="Verified payments, every initialized attempt, and raw webhook events. Verification always re-checks Paystack — webhook bodies are never trusted for amounts."
        action={
          <>
            <Btn size="sm" variant="outline" onClick={reconcileAll} loading={busy === 'all'}><RefreshCw className="size-3.5" /> Reconcile pending</Btn>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs tabs={[{ key: 'payments', label: 'Payments' }, { key: 'attempts', label: 'Attempts' }, { key: 'webhooks', label: 'Webhook events' }]} value={tab} onChange={setTab} />
        <form onSubmit={verify} className="ml-auto flex w-full max-w-[360px] items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Verify reference (SKY-…)" className="pl-8 font-mono text-[12.5px]" />
          </div>
          <Btn type="submit" size="sm" variant="outline" loading={busy === 'verify'} disabled={!reference.trim()}>Verify</Btn>
        </form>
      </div>

      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}

      {tab === 'payments' ? (
        <Card>
          {isLoading && !data ? <Loading /> : !data?.payments?.length ? (
            <Empty title="No verified payments yet">Payments appear here once Paystack confirms the reference, amount and currency.</Empty>
          ) : (
            <Table>
              <thead><tr><Th>Reference</Th><Th>Order</Th><Th className="text-right">Amount</Th><Th>Mode</Th><Th>Source</Th><Th>Verified</Th></tr></thead>
              <tbody>
                {data.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <Td className="font-mono text-[12px]">{p.reference}</Td>
                    <Td>{p.order ? <Link href={`/ceo/orders/${p.order.id}`} className="font-mono text-[12.5px] text-brand hover:underline">{p.order.orderNumber}</Link> : '—'}</Td>
                    <Td className="text-right font-mono text-[12.5px]">{formatMoney(p.amountMinor, p.currency)}</Td>
                    <Td><Badge tone={p.mode === 'live' ? 'ok' : 'warn'}>{p.mode}</Badge></Td>
                    <Td className="text-[12px] text-muted-foreground">{p.verificationSource}</Td>
                    <Td className="text-[12px] text-muted-foreground">{new Date(p.verifiedAt).toLocaleString()}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      ) : null}

      {tab === 'attempts' ? (
        <Card>
          {!data?.attempts?.length ? <Empty title="No payment attempts yet">Attempts are created when an order gets a payment link.</Empty> : (
            <Table>
              <thead><tr><Th>Reference</Th><Th>Order</Th><Th>Status</Th><Th className="text-right">Amount</Th><Th>Mode</Th><Th>Initialized</Th><Th /></tr></thead>
              <tbody>
                {data.attempts.map((a) => (
                  <tr key={a.id} className="align-top hover:bg-muted/30">
                    <Td className="font-mono text-[12px]">{a.reference}</Td>
                    <Td>{a.order ? <Link href={`/ceo/orders/${a.order.id}`} className="font-mono text-[12.5px] text-brand hover:underline">{a.order.orderNumber}</Link> : '—'}</Td>
                    <Td>
                      <StatusPill status={a.status} />
                      {a.failureReason ? <p className="mt-1 max-w-[220px] text-[11px] text-muted-foreground">{a.failureReason}</p> : null}
                    </Td>
                    <Td className="text-right font-mono text-[12.5px]">{formatMoney(a.amountMinor, a.currency)}</Td>
                    <Td><Badge tone={a.mode === 'live' ? 'ok' : 'warn'}>{a.mode}</Badge></Td>
                    <Td className="text-[12px] text-muted-foreground">{new Date(a.initializedAt).toLocaleString()}</Td>
                    <Td>
                      <div className="flex justify-end gap-1.5">
                        {a.authorizationUrl ? <a href={a.authorizationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-brand hover:underline"><ExternalLink className="size-3.5" /> Open</a> : null}
                        {['initialized', 'pending', 'mismatch', 'abandoned'].includes(a.status) ? (
                          <Btn size="xs" variant="outline" onClick={() => reconcile(a.id)} loading={busy === a.id}>Reconcile</Btn>
                        ) : null}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      ) : null}

      {tab === 'webhooks' ? (
        <Card>
          {!hooks?.events?.length ? <Empty title="No webhook events received">Point Paystack webhooks to <span className="font-mono">/api/v1/webhooks/paystack</span> and events will be logged here with signature validity.</Empty> : (
            <Table>
              <thead><tr><Th>Event</Th><Th>Reference</Th><Th>Signature</Th><Th>Status</Th><Th>Result</Th><Th>Received</Th></tr></thead>
              <tbody>
                {hooks.events.map((e: any) => (
                  <tr key={e._id} className="align-top">
                    <Td className="font-mono text-[12px]">{e.eventType || '—'}</Td>
                    <Td className="font-mono text-[12px]">{e.reference ?? '—'}</Td>
                    <Td>{e.signatureValid ? <Badge tone="ok">valid</Badge> : <Badge tone="danger">invalid</Badge>}</Td>
                    <Td><StatusPill status={e.status} /></Td>
                    <Td className="max-w-[240px] truncate font-mono text-[11px] text-muted-foreground">{e.processingResult ? JSON.stringify(e.processingResult) : '—'}</Td>
                    <Td className="text-[12px] text-muted-foreground">{new Date(e.receivedAt).toLocaleString()}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      ) : null}

      <Notice tone="neutral">
        Configure the Paystack webhook URL as <span className="font-mono">{'{BACKEND_URL}'}/api/v1/webhooks/paystack</span>. Invalid signatures are rejected with 401 and recorded. Even a valid <span className="font-mono">charge.success</span> is re-verified before any order becomes paid.
      </Notice>
    </div>
  )
}
