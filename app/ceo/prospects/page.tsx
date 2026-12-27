'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Mail, Play, Search, Send, X } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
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
  Table,
  Tabs,
  Td,
  Textarea,
  Th,
  statusTone,
} from '@/components/ui-kit'

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'ready_for_conversation', label: 'Ready for outreach' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'responded', label: 'Responded' },
  { key: 'opted_out', label: 'Opted out' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'duplicate', label: 'Duplicate' },
]

export default function ProspectsPage() {
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = `/prospects?page=${page}&limit=20${status ? `&status=${status}` : ''}${search ? `&search=${encodeURIComponent(search)}` : ''}`
  const { data, error, isLoading, mutate } = useApi<any>(query, {}, 15_000)
  const { data: settingsData, mutate: mutateSettings } = useApi<any>('/settings')
  const [contactFor, setContactFor] = useState<any | null>(null)
  const [rejectFor, setRejectFor] = useState<any | null>(null)
  const [email, setEmail] = useState('')
  const [sourceNote, setSourceNote] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const target = settingsData?.settings?.targetMarket ?? { industries: [], geographies: [], profile: '' }
  const [industries, setIndustries] = useState<string | null>(null)
  const [geographies, setGeographies] = useState<string | null>(null)
  const [profile, setProfile] = useState<string | null>(null)
  const [limit, setLimit] = useState(10)

  const indValue = industries ?? (target.industries ?? []).join(', ')
  const geoValue = geographies ?? (target.geographies ?? []).join(', ')
  const profileValue = profile ?? target.profile ?? ''

  const run = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('run')
    try {
      const split = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean)
      const result = await api('/prospects/run', {
        method: 'POST',
        body: { industries: split(indValue), geographies: split(geoValue), profile: profileValue, limit },
      })
      toast.success('Prospecting run queued — the worker is searching public sources now')
      await mutateSettings()
      setTimeout(() => mutate(), 5000)
      void result
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const outreach = async (p: any) => {
    setBusy(p.id)
    try {
      const result = await api(`/prospects/${p.id}/outreach`, { method: 'POST', body: {} })
      if (result.status === 'sent') toast.success(`Outreach email sent to ${p.contactEmail}`)
      else toast.warning(`Outreach not sent: ${String(result.status).replace(/_/g, ' ')}${result.reason ? ` (${result.reason})` : ''}`)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const saveContact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!contactFor) return
    setBusy(contactFor.id)
    try {
      await api(`/prospects/${contactFor.id}/contact`, { method: 'POST', body: { email, sourceNote } })
      toast.success('Verified contact saved')
      setContactFor(null)
      setEmail('')
      setSourceNote('')
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const reject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rejectFor) return
    setBusy(rejectFor.id)
    try {
      await api(`/prospects/${rejectFor.id}/reject`, { method: 'POST', body: { reason: rejectReason } })
      toast.success('Prospect rejected')
      setRejectFor(null)
      setRejectReason('')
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
        title="Prospects"
        description="Companies discovered from public sources with evidence attached. Nothing is invented — missing fields stay honestly empty."
      />

      <Card>
        <CardHeader eyebrow="Prospecting agent" title="Target market & run" description="The agent searches with SearXNG, reads pages and extracts only what the sources support." />
        <form onSubmit={run} className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[1fr_1fr_1.4fr_auto] lg:items-end">
          <Field label="Industries" hint="Comma separated">
            <Input value={indValue} onChange={(e) => setIndustries(e.target.value)} placeholder="Robotics, Manufacturing" />
          </Field>
          <Field label="Geographies" hint="Comma separated">
            <Input value={geoValue} onChange={(e) => setGeographies(e.target.value)} placeholder="United Kingdom, Germany" />
          </Field>
          <Field label="Target profile">
            <Input value={profileValue} onChange={(e) => setProfile(e.target.value)} placeholder="Mid-market B2B firms with public contact pages" />
          </Field>
          <div className="flex items-end gap-2">
            <Field label="Limit" className="w-24">
              <Select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                {[5, 10, 15, 25].map((n) => <option key={n} value={n}>{n}</option>)}
              </Select>
            </Field>
            <Btn type="submit" loading={busy === 'run'} disabled={!indValue.trim() && !profileValue.trim()}><Play className="size-4" /> Run</Btn>
          </div>
        </form>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Tabs tabs={FILTERS} value={status} onChange={(k) => { setStatus(k); setPage(1) }} />
        <div className="relative ml-auto w-full max-w-[240px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search company or domain" className="pl-8" />
        </div>
      </div>

      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading && !data ? <Loading /> : !data?.items?.length ? (
          <Empty title="No prospects here">Set a target market and run the Prospecting Agent, or clear the filters.</Empty>
        ) : (
          <>
            <Table>
              <thead>
                <tr><Th>Company</Th><Th>Industry / location</Th><Th>Status</Th><Th>Contact</Th><Th>Score</Th><Th /></tr>
              </thead>
              <tbody>
                {data.items.map((p: any) => (
                  <tr key={p.id} className="align-top hover:bg-muted/30">
                    <Td>
                      <a href={p.website} target="_blank" rel="noreferrer" className="text-[13.5px] font-medium text-brand hover:underline">{p.companyName}</a>
                      <p className="font-mono text-[11.5px] text-muted-foreground">{p.domain}</p>
                      {p.description ? <p className="mt-1 max-w-[300px] text-[12px] leading-4 text-muted-foreground line-clamp-2">{p.description}</p> : null}
                    </Td>
                    <Td className="text-[12.5px] text-muted-foreground">{p.industry ?? '—'}<br />{[p.city, p.country].filter(Boolean).join(', ') || '—'}</Td>
                    <Td><StatusPill status={p.qualificationStatus} />{p.rejectionReason ? <p className="mt-1 text-[11px] text-muted-foreground">{p.rejectionReason}</p> : null}</Td>
                    <Td>
                      {p.contactEmail ? (
                        <span className="font-mono text-[11.5px]">{p.contactEmail}</span>
                      ) : (
                        <Badge tone="warn">no verified email</Badge>
                      )}
                      {p.contactEmailSource ? <p className="mt-1 text-[10.5px] text-muted-foreground">{p.contactEmailSource}</p> : null}
                    </Td>
                    <Td className="font-mono text-[12px]">{p.qualificationScore}</Td>
                    <Td>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {['qualified', 'ready_for_conversation'].includes(p.qualificationStatus) ? (
                          <>
                            {!p.contactEmail ? <Btn size="xs" variant="outline" onClick={() => { setContactFor(p); setEmail(''); setSourceNote('') }}><Mail className="size-3" /> Add contact</Btn> : null}
                            {p.contactEmail ? (
                              <Btn size="xs" onClick={() => outreach(p)} loading={busy === p.id}><Send className="size-3" /> Outreach</Btn>
                            ) : null}
                            <Btn size="xs" variant="ghost" onClick={() => { setRejectFor(p); setRejectReason('') }}><X className="size-3" /> Reject</Btn>
                          </>
                        ) : null}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex items-center justify-between px-4 py-2.5 text-[12px] text-muted-foreground">
              <span>Page {data.page} of {Math.max(1, data.pages)} · {data.total} prospect(s)</span>
              <div className="flex gap-1.5">
                <Btn size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Btn>
                <Btn size="xs" variant="outline" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</Btn>
              </div>
            </div>
          </>
        )}
      </Card>

      <Notice tone="neutral">
        Outreach respects the suppression list, the daily limit and your allowlist in test mode. The sample offer is 10 companies, once per customer.
      </Notice>

      <Modal open={!!contactFor} onClose={() => setContactFor(null)} title={`Add verified contact — ${contactFor?.companyName ?? ''}`}>
        <form onSubmit={saveContact} className="space-y-4">
          <Notice tone="warn">Only add an address you have verified from a public source. The agent never guesses emails.</Notice>
          <Field label="Contact email" required>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@company.com" required className="font-mono" />
          </Field>
          <Field label="Where you found it">
            <Textarea value={sourceNote} onChange={(e) => setSourceNote(e.target.value)} rows={2} placeholder="e.g. Public contact page, 26 Dec" />
          </Field>
          <Btn type="submit" loading={busy === contactFor?.id}>Save contact</Btn>
        </form>
      </Modal>

      <Modal open={!!rejectFor} onClose={() => setRejectFor(null)} title={`Reject — ${rejectFor?.companyName ?? ''}`}>
        <form onSubmit={reject} className="space-y-4">
          <Field label="Reason" required>
            <Textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={2} required placeholder="Not a fit: wrong segment" />
          </Field>
          <Btn type="submit" variant="danger" loading={busy === rejectFor?.id}>Reject prospect</Btn>
        </form>
      </Modal>
    </div>
  )
}
