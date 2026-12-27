'use client'

import { useState } from 'react'
import Link from 'next/link'
import { errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import { Badge, Card, Empty, ErrorBox, Loading, PageHeader, StatusPill, Table, Tabs, Td, Th } from '@/components/ui-kit'

const TABS = [
  { key: '', label: 'All' },
  { key: 'pending_payment', label: 'Awaiting payment' },
  { key: 'paid', label: 'Paid' },
  { key: 'in_preparation', label: 'In preparation' },
  { key: 'research_completed', label: 'Research done' },
  { key: 'report_ready', label: 'Report ready' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'needs_review', label: 'Needs review' },
  { key: 'cancelled', label: 'Cancelled' },
]

export default function OrdersPage() {
  const [status, setStatus] = useState('')
  const { data, error, isLoading } = useApi<{ orders: any[] }>(`/orders${status ? `?status=${status}` : ''}`, {}, 12_000)

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" description="Paid orders move through preparation, research, report generation, quality gates and delivery. Open an order to see every step and act on exceptions." />
      <Tabs tabs={TABS} value={status} onChange={setStatus} />
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading && !data ? <Loading /> : !data?.orders?.length ? (
          <Empty title="No orders here">Orders are created when a customer accepts an approved offer, or from a manual deal.</Empty>
        ) : (
          <Table>
            <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Package</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Target</Th></tr></thead>
            <tbody>
              {data.orders.map((o) => {
                const overdue = o.dueAt && !o.deliveredAt && new Date(o.dueAt) < new Date() && !['cancelled'].includes(o.status)
                return (
                  <tr key={o.id} className="hover:bg-muted/30">
                    <Td><Link href={`/ceo/orders/${o.id}`} className="font-mono text-[12.5px] font-medium text-brand hover:underline">{o.orderNumber}</Link></Td>
                    <Td>
                      <p className="text-[13px] text-foreground">{o.customer?.name ?? '—'}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{o.customer?.email}</p>
                    </Td>
                    <Td className="text-[12.5px] text-muted-foreground">{o.packageName} · {o.companyCount} companies</Td>
                    <Td className="text-right font-mono text-[12.5px]">{formatMoney(o.amountMinor, o.currency)}</Td>
                    <Td>
                      <StatusPill status={o.status} />
                      {o.delayReason ? <p className="mt-1 max-w-[220px] truncate text-[11px] text-danger" title={o.delayReason}>{o.delayReason}</p> : null}
                    </Td>
                    <Td className="text-[12px] text-muted-foreground">
                      {o.dueAt ? new Date(o.dueAt).toLocaleString() : '—'}
                      {overdue ? <Badge tone="danger" className="ml-1.5">overdue</Badge> : null}
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
