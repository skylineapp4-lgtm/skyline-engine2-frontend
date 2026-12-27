'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { FileDown, Plus, Search, ShieldOff } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import {
  Badge,
  Btn,
  Card,
  CardHeader,
  Empty,
  ErrorBox,
  Field,
  Input,
  KeyVal,
  Loading,
  Modal,
  Notice,
  PageHeader,
  StatusPill,
  StatusPill as Pill,
  Table,
  Td,
  Th,
} from '@/components/ui-kit'

export default function CustomersPage() {
  const [search, setSearch] = useState('')
  const { data, error, isLoading, mutate } = useApi<{ customers: any[] }>(`/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`, {}, 20_000)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { data: detail, mutate: mutateDetail } = useApi<any>(selectedId ? `/customers/${selectedId}` : null, {}, 15_000)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', contactName: '', country: '' })
  const [busy, setBusy] = useState<string | null>(null)

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('create')
    try {
      const result = await api('/customers', { method: 'POST', body: form })
      toast.success('Customer created')
      setCreateOpen(false)
      setForm({ name: '', email: '', contactName: '', country: '' })
      await mutate()
      setSelectedId(result.customer._id)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const sendSample = async (customer: any) => {
    setBusy('sample')
    try {
      const result = await api(`/customers/${customer.id ?? customer._id}/sample`, { method: 'POST', body: {} })
      if (result.status === 'sent') toast.success('Sample report sent with PDF attached')
      else toast.warning(`Sample not sent: ${String(result.status).replace(/_/g, ' ')}${result.reason ? ` (${result.reason})` : ''}`)
      mutateDetail()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const suppress = async (customer: any) => {
    setBusy('suppress')
    try {
      await api(`/customers/${customer.id ?? customer._id}/suppress`, { method: 'POST', body: { reason: 'Suppressed from CEO customer view' } })
      toast.success('Customer suppressed — no further email will be sent')
      mutateDetail()
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  if (isLoading && !data) return <Loading />

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        description="Every company and contact that has been reached, replied, received a sample, or bought. Data is scoped to assigned cases for employees."
        action={<Btn size="sm" onClick={() => setCreateOpen(true)}><Plus className="size-4" /> New customer</Btn>}
      />
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
        <Card>
          <div className="border-b border-border p-3">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or domain" className="pl-8" />
            </div>
          </div>
          {!data?.customers?.length ? (
            <Empty title="No customers yet">Prospects who respond, receive a sample or accept an offer appear here.</Empty>
          ) : (
            <Table>
              <thead><tr><Th>Customer</Th><Th>Source</Th><Th>Sample</Th><Th /></tr></thead>
              <tbody>
                {data.customers.map((c) => (
                  <tr key={c.id} className={`cursor-pointer hover:bg-muted/40 ${selectedId === c.id ? 'bg-brand-soft/50' : ''}`} onClick={() => setSelectedId(c.id)}>
                    <Td>
                      <p className="text-[13.5px] font-medium text-foreground">{c.name}</p>
                      <p className="font-mono text-[11.5px] text-muted-foreground">{c.email}</p>
                    </Td>
                    <Td><Badge tone="neutral">{c.source}</Badge></Td>
                    <Td>{c.sampleUsed ? <Badge tone="ok">sent</Badge> : <span className="text-[12px] text-muted-foreground">not yet</span>}</Td>
                    <Td className="text-right text-[11.5px] text-muted-foreground">{new Date(c.createdAt).toLocaleDateString()}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card className="h-fit">
          {!selectedId ? (
            <Empty title="Select a customer">Pick a customer to see their conversations, orders and cases.</Empty>
          ) : !detail ? (
            <Loading />
          ) : (
            <>
              <CardHeader
                eyebrow="Customer record"
                title={detail.customer.name}
                description={detail.customer.email}
                action={detail.suppressed ? <Badge tone="danger">suppressed</Badge> : null}
              />
              <div className="space-y-4 px-4 py-4 sm:px-5">
                <dl>
                  <KeyVal label="Contact">{detail.customer.contactName ?? '—'}</KeyVal>
                  <KeyVal label="Domain">{detail.customer.domain ?? '—'}</KeyVal>
                  <KeyVal label="Country">{detail.customer.country ?? '—'}</KeyVal>
                  <KeyVal label="Sample">{detail.customer.sampleUsed ? `Sent ${new Date(detail.customer.sampleUsedAt).toLocaleString()}` : 'Not sent'}</KeyVal>
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Btn size="sm" onClick={() => sendSample(detail.customer)} loading={busy === 'sample'} disabled={detail.customer.sampleUsed || detail.suppressed}>
                    <FileDown className="size-4" /> Send free sample
                  </Btn>
                  <Btn size="sm" variant="outline" onClick={() => suppress(detail.customer)} loading={busy === 'suppress'} disabled={detail.suppressed}>
                    <ShieldOff className="size-4" /> Suppress
                  </Btn>
                </div>
                <div>
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Conversations</p>
                  {detail.conversations.length ? detail.conversations.map((c: any) => (
                    <Link key={c.id} href={`/ceo/conversations/${c.id}`} className="mb-1 flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-[12.5px] hover:bg-muted">
                      <span className="truncate text-foreground">{c.subject || 'Conversation'}</span>
                      <StatusPill status={c.status} />
                    </Link>
                  )) : <p className="text-[12.5px] text-muted-foreground">None yet.</p>}
                </div>
                <div>
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Orders</p>
                  {detail.orders.length ? detail.orders.map((o: any) => (
                    <Link key={o.id} href={`/ceo/orders/${o.id}`} className="mb-1 flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-[12.5px] hover:bg-muted">
                      <span className="font-mono text-brand">{o.orderNumber}</span>
                      <span className="flex items-center gap-2"><span className="font-mono text-muted-foreground">{formatMoney(o.amountMinor, o.currency)}</span><Pill status={o.status} /></span>
                    </Link>
                  )) : <p className="text-[12.5px] text-muted-foreground">None yet.</p>}
                </div>
                <div>
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Support cases</p>
                  {detail.cases.length ? detail.cases.map((c: any) => (
                    <Link key={c.id} href={`/ceo/support/${c.id}`} className="mb-1 flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-[12.5px] hover:bg-muted">
                      <span className="truncate text-foreground">{c.caseNumber} · {c.title}</span>
                      <StatusPill status={c.status} />
                    </Link>
                  )) : <p className="text-[12.5px] text-muted-foreground">None.</p>}
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <Notice tone="neutral">Free samples are generated from 10 qualified prospects with public sources and are limited to once per customer.</Notice>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New customer">
        <form onSubmit={create} className="space-y-4">
          <Field label="Company name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Email" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact name"><Input value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></Field>
            <Field label="Country"><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field>
          </div>
          <Btn type="submit" loading={busy === 'create'}>Create customer</Btn>
        </form>
      </Modal>
    </div>
  )
}
