'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus, Tag } from 'lucide-react'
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
  Loading,
  Modal,
  Notice,
  PageHeader,
  Select,
  StatusPill,
  Textarea,
} from '@/components/ui-kit'

const CURRENCIES = ['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'NGN']

export default function PricingPage() {
  const { data, error, isLoading, mutate } = useApi<{ packages: any[]; catalog: any[] }>('/packages?all=1', {}, 15_000)
  const [createOpen, setCreateOpen] = useState(false)
  const [priceFor, setPriceFor] = useState<any | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [form, setForm] = useState({ key: '', name: '', description: '', companyCount: '10', amount: '', currency: 'USD', terms: '', deliverables: 'Evidence-based company report (PDF)' })
  const [priceForm, setPriceForm] = useState({ amount: '', currency: 'USD', terms: '', notes: '' })

  const createPackage = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('create')
    try {
      const amountMinor = Math.round(Number(form.amount) * 100)
      if (!Number.isFinite(amountMinor) || amountMinor < 0) throw new Error('Enter a valid price')
      await api('/packages', {
        method: 'POST',
        body: {
          key: form.key,
          name: form.name,
          description: form.description,
          companyCount: Number(form.companyCount),
          amountMinor,
          currency: form.currency,
          terms: form.terms,
          deliverables: form.deliverables.split('\n').map((s) => s.trim()).filter(Boolean),
        },
      })
      toast.success('Package created with an approved price version')
      setCreateOpen(false)
      setForm({ key: '', name: '', description: '', companyCount: '10', amount: '', currency: 'USD', terms: '', deliverables: 'Evidence-based company report (PDF)' })
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const addPrice = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!priceFor) return
    setBusy('price')
    try {
      const amountMinor = Math.round(Number(priceForm.amount) * 100)
      await api(`/packages/${priceFor._id}/prices`, { method: 'POST', body: { amountMinor, currency: priceForm.currency, terms: priceForm.terms, notes: priceForm.notes } })
      toast.success('New price version published — existing orders keep their snapshot')
      setPriceFor(null)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const setStatus = async (pkg: any, status: string) => {
    setBusy(pkg._id)
    try {
      await api(`/packages/${pkg._id}`, { method: 'PATCH', body: { status } })
      toast.success(`Package ${status}`)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  if (isLoading && !data) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>

  return (
    <div className="space-y-5">
      <PageHeader
        title="Packages & pricing"
        description="Only active packages with an approved price version can be sold. Changing a price creates a new version; accepted offers and orders keep their own snapshot."
        action={<Btn size="sm" onClick={() => setCreateOpen(true)}><Plus className="size-4" /> New package</Btn>}
      />
      <Notice tone="neutral">
        The Sales and Conversation agents quote only what is approved here. Anything else becomes a custom quote request in your approval queue.
      </Notice>

      {!data?.packages?.length ? (
        <Card><Empty title="No packages yet">Create your first package with an approved price so agents can close deals.</Empty></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.packages.map((p) => (
            <Card key={p._id}>
              <CardHeader
                eyebrow={`${p.custom ? 'custom quote' : 'package'} · ${p.key}`}
                title={p.name}
                description={p.description || undefined}
                action={<StatusPill status={p.status} />}
              />
              <div className="space-y-3 px-4 py-4 sm:px-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Active approved price</p>
                    <p className="mt-0.5 font-mono text-2xl font-semibold text-foreground">{p.activePrice ? formatMoney(p.activePrice.amountMinor, p.activePrice.currency) : '—'}</p>
                  </div>
                  <Badge tone="neutral">{p.companyCount} companies</Badge>
                </div>
                {p.activePrice ? (
                  <p className="text-[12px] leading-5 text-muted-foreground">v{p.activePrice.version} · approved by {p.activePrice.approvedBy} on {new Date(p.activePrice.approvedAt).toLocaleDateString()} {p.activePrice.terms ? `· ${p.activePrice.terms}` : ''}</p>
                ) : null}
                {p.deliverables?.length ? <p className="text-[12.5px] text-foreground">Deliverables: {p.deliverables.join(' · ')}</p> : null}
                {p.custom ? <Notice tone="neutral">Created from a CEO-approved custom quote — archived when no longer needed.</Notice> : (
                  <div className="flex flex-wrap gap-2">
                    <Btn size="sm" variant="outline" onClick={() => { setPriceFor(p); setPriceForm({ amount: p.activePrice ? String(p.activePrice.amountMinor / 100) : '', currency: p.activePrice?.currency ?? 'USD', terms: p.activePrice?.terms ?? '', notes: '' }) }}>
                      <Tag className="size-3.5" /> New price version
                    </Btn>
                    {p.status === 'active' ? <Btn size="sm" variant="ghost" loading={busy === p._id} onClick={() => setStatus(p, 'archived')}>Archive</Btn> : <Btn size="sm" variant="ghost" loading={busy === p._id} onClick={() => setStatus(p, 'active')}>Reactivate</Btn>}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New package" wide>
        <form onSubmit={createPackage} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Package key" hint="lowercase, e.g. growth-25" required><Input value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} required className="font-mono" /></Field>
            <Field label="Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          </div>
          <Field label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Companies" required><Input type="number" min={1} value={form.companyCount} onChange={(e) => setForm({ ...form, companyCount: e.target.value })} required /></Field>
            <Field label="Price" hint="Major units" required><Input type="number" min={0} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required className="font-mono" /></Field>
            <Field label="Currency" required>
              <Select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Terms"><Textarea value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} rows={2} placeholder="Payment in advance. Delivered as a PDF within 3 business days of verified payment." /></Field>
          <Field label="Deliverables" hint="One per line"><Textarea value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} rows={2} /></Field>
          <Btn type="submit" loading={busy === 'create'}>Create package & approve price</Btn>
        </form>
      </Modal>

      <Modal open={!!priceFor} onClose={() => setPriceFor(null)} title={`New price version — ${priceFor?.name ?? ''}`}>
        <form onSubmit={addPrice} className="space-y-4">
          <Notice tone="warn">The current version is retired for new offers. Existing deals and orders keep the price they were accepted at.</Notice>
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <Field label="New price (major units)" required><Input type="number" min={0} step="0.01" value={priceForm.amount} onChange={(e) => setPriceForm({ ...priceForm, amount: e.target.value })} required className="font-mono" /></Field>
            <Field label="Currency" required>
              <Select value={priceForm.currency} onChange={(e) => setPriceForm({ ...priceForm, currency: e.target.value })}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Terms"><Textarea value={priceForm.terms} onChange={(e) => setPriceForm({ ...priceForm, terms: e.target.value })} rows={2} /></Field>
          <Field label="Internal note"><Input value={priceForm.notes} onChange={(e) => setPriceForm({ ...priceForm, notes: e.target.value })} /></Field>
          <Btn type="submit" loading={busy === 'price'}>Publish price version</Btn>
        </form>
      </Modal>
    </div>
  )
}
