'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import {
  Badge,
  Btn,
  Card,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Select,
  StatusPill,
  Table,
  Td,
  Textarea,
  Th,
} from '@/components/ui-kit'

export default function DealsPage() {
  const { data, error, isLoading, mutate } = useApi<{ deals: any[] }>('/deals', {}, 15_000)
  const { data: customersData } = useApi<{ customers: any[] }>('/customers')
  const { data: packagesData } = useApi<any>('/packages')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ customerId: '', packageKey: '', mode: 'package', companyCount: '', scope: '', industries: '', geographies: '', targetProfile: '' })
  const [busy, setBusy] = useState<string | null>(null)
  const [agreementFor, setAgreementFor] = useState<any | null>(null)
  const [agreementText, setAgreementText] = useState('')
  const [declineFor, setDeclineFor] = useState<any | null>(null)
  const [declineReason, setDeclineReason] = useState('')

  const catalog = packagesData?.catalog ?? []
  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('create')
    try {
      const split = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean)
      const body: any = {
        customerId: form.customerId,
        requirements: { industries: split(form.industries), geographies: split(form.geographies), targetProfile: form.targetProfile },
      }
      if (form.mode === 'package') body.packageKey = form.packageKey
      else { body.companyCount = Number(form.companyCount); body.scope = form.scope }
      await api('/deals', { method: 'POST', body })
      toast.success(form.mode === 'package' ? 'Offer created from the approved catalog' : 'Custom deal created — CEO quote approval requested')
      setOpen(false)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const agree = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agreementFor) return
    setBusy('agree')
    try {
      await api(`/deals/${agreementFor._id}/agreement`, { method: 'POST', body: { agreementText } })
      toast.success('Agreement recorded — order and payment link are being created')
      setAgreementFor(null)
      setAgreementText('')
      setTimeout(() => mutate(), 3000)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const decline = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!declineFor) return
    setBusy('decline')
    try {
      await api(`/deals/${declineFor._id}/decline`, { method: 'POST', body: { reason: declineReason } })
      toast.success('Deal declined')
      setDeclineFor(null)
      setDeclineReason('')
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
        title="Deals"
        description="Offers, approvals and acceptances. Prices are copied from approved price versions — an order can only exist after a recorded customer agreement."
        action={<Btn size="sm" onClick={() => setOpen(true)}><Plus className="size-4" /> New deal (manual)</Btn>}
      />
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading && !data ? <Loading /> : !data?.deals?.length ? (
          <Empty title="No deals yet">Deals appear when the Sales Agent presents an offer, or when you create one manually.</Empty>
        ) : (
          <Table>
            <thead><tr><Th>Customer</Th><Th>Scope</Th><Th>Price snapshot</Th><Th>Status</Th><Th /></tr></thead>
            <tbody>
              {data.deals.map((d) => (
                <tr key={d._id} className="align-top">
                  <Td>
                    <p className="text-[13.5px] font-medium text-foreground">{d.customer?.name ?? '—'}</p>
                    <p className="font-mono text-[11.5px] text-muted-foreground">{d.customer?.email}</p>
                  </Td>
                  <Td className="text-[12.5px] text-muted-foreground">
                    {d.agreedPrice?.packageName ?? (d.custom ? 'Custom scope' : '—')} · {d.companyCount} companies
                    {d.requirements?.industries?.length ? <p>{d.requirements.industries.join(', ')}</p> : null}
                  </Td>
                  <Td className="font-mono text-[12.5px]">
                    {d.agreedPrice?.amountMinor != null ? formatMoney(d.agreedPrice.amountMinor, d.agreedPrice.currency) : 'Awaiting approval'}
                  </Td>
                  <Td>
                    <StatusPill status={d.status} />
                    {d.orderId ? <Link href={`/ceo/orders/${d.orderId}`} className="mt-1 block text-[11.5px] text-brand hover:underline">View order</Link> : null}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {d.status === 'offer_presented' ? (
                        <>
                          <Btn size="xs" onClick={() => { setAgreementFor(d); setAgreementText('') }}>Record agreement</Btn>
                          <Btn size="xs" variant="ghost" onClick={() => { setDeclineFor(d); setDeclineReason('') }}>Decline</Btn>
                        </>
                      ) : null}
                      {d.status === 'quote_pending_approval' ? <Badge tone="warn">awaiting CEO quote</Badge> : null}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <Notice tone="neutral">
        Orders start in <span className="font-mono">pending_payment</span>. Preparation only starts once Paystack verification confirms reference, amount, currency and order metadata.
      </Notice>

      <Modal open={open} onClose={() => setOpen(false)} title="New manual deal" wide>
        <form onSubmit={create} className="space-y-4">
          <Field label="Customer" required>
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required>
              <option value="">Select customer…</option>
              {(customersData?.customers ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
            </Select>
          </Field>
          <div className="flex gap-2">
            <Btn type="button" size="sm" variant={form.mode === 'package' ? 'primary' : 'outline'} onClick={() => setForm({ ...form, mode: 'package' })}>Approved package</Btn>
            <Btn type="button" size="sm" variant={form.mode === 'custom' ? 'primary' : 'outline'} onClick={() => setForm({ ...form, mode: 'custom' })}>Custom (needs approval)</Btn>
          </div>
          {form.mode === 'package' ? (
            <Field label="Package" hint="Price is copied from the active approved version." required>
              <Select value={form.packageKey} onChange={(e) => setForm({ ...form, packageKey: e.target.value })} required>
                <option value="">Select package…</option>
                {catalog.map((p: any) => (
                  <option key={p.key} value={p.key}>{p.name} — {formatMoney(p.activePrice.amountMinor, p.activePrice.currency)}</option>
                ))}
              </Select>
            </Field>
          ) : (
            <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
              <Field label="Companies" required><Input type="number" min={1} value={form.companyCount} onChange={(e) => setForm({ ...form, companyCount: e.target.value })} required /></Field>
              <Field label="Scope summary" required><Input value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} placeholder="What is included" required /></Field>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Industries"><Input value={form.industries} onChange={(e) => setForm({ ...form, industries: e.target.value })} placeholder="Robotics, Logistics" /></Field>
            <Field label="Geographies"><Input value={form.geographies} onChange={(e) => setForm({ ...form, geographies: e.target.value })} placeholder="United Kingdom" /></Field>
          </div>
          <Field label="Target profile"><Textarea value={form.targetProfile} onChange={(e) => setForm({ ...form, targetProfile: e.target.value })} rows={2} /></Field>
          <Btn type="submit" loading={busy === 'create'}>Create deal</Btn>
        </form>
      </Modal>

      <Modal open={!!agreementFor} onClose={() => setAgreementFor(null)} title="Record customer agreement">
        <form onSubmit={agree} className="space-y-4">
          <Notice tone="brand">
            Confirm the customer explicitly accepted the presented offer at {agreementFor?.agreedPrice?.amountMinor != null ? formatMoney(agreementFor.agreedPrice.amountMinor, agreementFor.agreedPrice.currency) : 'the approved price'}. Paste their exact words.
          </Notice>
          <Field label="Customer acceptance (verbatim)" required>
            <Textarea value={agreementText} onChange={(e) => setAgreementText(e.target.value)} rows={3} required placeholder="Yes, please proceed with the 25-company package at $2,499." />
          </Field>
          <Btn type="submit" loading={busy === 'agree'}>Record agreement & create order</Btn>
        </form>
      </Modal>

      <Modal open={!!declineFor} onClose={() => setDeclineFor(null)} title="Decline deal">
        <form onSubmit={decline} className="space-y-4">
          <Field label="Reason" required><Textarea value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} rows={2} required /></Field>
          <Btn type="submit" variant="danger" loading={busy === 'decline'}>Decline deal</Btn>
        </form>
      </Modal>
    </div>
  )
}
