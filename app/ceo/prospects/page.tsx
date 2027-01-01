'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Mail, MessageCircle, Pencil, Phone, Play, Search, Send, User, X } from 'lucide-react'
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

const CONTACT_MISSING_LABELS: Record<string, string> = {
  contactEmail: 'email',
  contactPhone: 'phone',
  contactName: 'contact name',
  contactRole: 'role',
}

const EMPTY_CONTACT_FORM = { email: '', phone: '', contactName: '', contactRole: '', whatsapp: '', sourceNote: '' }

type ContactForm = typeof EMPTY_CONTACT_FORM

function missingContactFields(p: any): string[] {
  const missing: string[] = []
  if (!p.contactEmail) missing.push('contactEmail')
  if (!p.contactPhone) missing.push('contactPhone')
  if (!p.contactName) missing.push('contactName')
  if (!p.contactRole) missing.push('contactRole')
  return missing
}

function isContactReady(p: any): boolean {
  return missingContactFields(p).length === 0
}

function sourceLabel(source: string): string {
  if (!source) return ''
  if (!/^https?:\/\//i.test(source)) return source
  try {
    const parsed = new URL(source)
    return `${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}`
  } catch {
    return source
  }
}

export default function ProspectsPage() {
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = `/prospects?page=${page}&limit=20${status ? `&status=${status}` : ''}${search ? `&search=${encodeURIComponent(search)}` : ''}`
  const { data, error, isLoading, mutate } = useApi<any>(query, {}, 15_000)
  const { data: settingsData, mutate: mutateSettings } = useApi<any>('/settings')
  const [contactFor, setContactFor] = useState<any | null>(null)
  const [contactForm, setContactForm] = useState<ContactForm>(EMPTY_CONTACT_FORM)
  const [rejectFor, setRejectFor] = useState<any | null>(null)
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

  const openContact = (p: any) => {
    setContactFor(p)
    setContactForm({
      email: p.contactEmail ?? '',
      phone: p.contactPhone ?? '',
      contactName: p.contactName ?? '',
      contactRole: p.contactRole ?? '',
      whatsapp: p.whatsappNumber ?? '',
      sourceNote: '',
    })
  }

  const run = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('run')
    try {
      const split = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean)
      const result = await api('/prospects/run', {
        method: 'POST',
        body: { industries: split(indValue), geographies: split(geoValue), profile: profileValue, limit },
      })
      toast.success('Prospecting run queued — the agent is searching and reading company websites now')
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
    const body: Record<string, string> = {}
    for (const key of ['email', 'phone', 'contactName', 'contactRole', 'whatsapp', 'sourceNote'] as const) {
      const value = contactForm[key].trim()
      if (value) body[key] = value
    }
    if (Object.keys(body).length === 0 || (Object.keys(body).length === 1 && body.sourceNote)) {
      toast.error('Add at least one contact detail (email, phone, contact person, role or WhatsApp)')
      return
    }
    setBusy(contactFor.id)
    try {
      const result = await api(`/prospects/${contactFor.id}/contact`, { method: 'POST', body })
      const saved = result?.prospect
      if (saved?.qualificationStatus === 'ready_for_conversation') {
        toast.success('Contact verified — this prospect is ready for outreach')
      } else {
        toast.success('Contact details saved')
      }
      setContactFor(null)
      setContactForm(EMPTY_CONTACT_FORM)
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
        description="Companies discovered from public sources. The agent reads each company's own website for a named contact with role, a work email and a phone number — nothing is invented and missing fields stay honestly empty."
      />

      <Card>
        <CardHeader
          eyebrow="Prospecting agent"
          title="Target market & run"
          description="The agent searches with SearXNG, then crawls each company's own contact, imprint and team pages. Outreach opens only when the website verifies a named contact, email and phone."
        />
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
                <tr><Th>Company</Th><Th>Industry / location</Th><Th>Status</Th><Th>Verified contact</Th><Th>Score</Th><Th /></tr>
              </thead>
              <tbody>
                {data.items.map((p: any) => {
                  const missing = missingContactFields(p)
                  const ready = missing.length === 0
                  const editable = ['qualified', 'ready_for_conversation'].includes(p.qualificationStatus)
                  const showMissing = editable && !ready
                  return (
                    <tr key={p.id} className="align-top hover:bg-muted/30">
                      <Td>
                        <a href={p.website} target="_blank" rel="noreferrer" className="text-[13.5px] font-medium text-brand hover:underline">{p.companyName}</a>
                        <p className="font-mono text-[11.5px] text-muted-foreground">{p.domain}</p>
                        {p.description ? <p className="mt-1 max-w-[300px] text-[12px] leading-4 text-muted-foreground line-clamp-2">{p.description}</p> : null}
                      </Td>
                      <Td className="text-[12.5px] text-muted-foreground">{p.industry ?? '—'}<br />{[p.city, p.country].filter(Boolean).join(', ') || '—'}</Td>
                      <Td><StatusPill status={p.qualificationStatus} />{p.rejectionReason ? <p className="mt-1 text-[11px] text-muted-foreground">{p.rejectionReason}</p> : null}</Td>
                      <Td>
                        <div className="space-y-1.5">
                          {p.contactName || p.contactRole ? (
                            <p className="flex items-start gap-1.5 text-[12.5px] font-medium text-foreground">
                              <User className="mt-0.5 size-3 shrink-0 text-muted-foreground" />
                              <span>
                                {p.contactName || '—'}
                                {p.contactRole ? <span className="font-normal text-muted-foreground"> · {p.contactRole}</span> : null}
                              </span>
                            </p>
                          ) : (
                            <Badge tone="warn">no named contact</Badge>
                          )}
                          {p.contactEmail ? (
                            <p className="flex items-center gap-1.5 font-mono text-[11.5px] text-foreground">
                              <Mail className="size-3 shrink-0 text-muted-foreground" />
                              <span className="break-all">{p.contactEmail}</span>
                              {p.contactEmailKind === 'freemail' ? <span className="font-sans text-[10.5px] text-muted-foreground">free-mail</span> : null}
                            </p>
                          ) : (
                            <Badge tone="warn">no verified email</Badge>
                          )}
                          {p.contactPhone ? (
                            <p className="flex items-center gap-1.5 font-mono text-[11.5px] text-foreground">
                              <Phone className="size-3 shrink-0 text-muted-foreground" />
                              <span>{p.contactPhone}</span>
                              {p.contactPhoneType && p.contactPhoneType !== 'unknown' ? (
                                <span className="font-sans text-[10.5px] text-muted-foreground">{p.contactPhoneType}</span>
                              ) : null}
                            </p>
                          ) : (
                            <Badge tone="warn">no phone</Badge>
                          )}
                          {p.whatsappNumber ? (
                            <p className="flex items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground">
                              <MessageCircle className="size-3 shrink-0" />
                              <span>{p.whatsappNumber}</span>
                              <span className="font-sans text-[10.5px]">WhatsApp</span>
                            </p>
                          ) : null}
                          {p.contactEmailSource || p.contactPhoneSource ? (
                            <p className="max-w-[260px] truncate text-[10.5px] text-muted-foreground" title={p.contactEmailSource || p.contactPhoneSource}>
                              Source: {sourceLabel(p.contactEmailSource || p.contactPhoneSource)}
                            </p>
                          ) : null}
                          {showMissing ? (
                            <p className="text-[10.5px] text-muted-foreground">
                              Missing: {missing.map((field) => CONTACT_MISSING_LABELS[field]).join(' · ')}
                            </p>
                          ) : null}
                        </div>
                      </Td>
                      <Td className="font-mono text-[12px]">{p.qualificationScore}</Td>
                      <Td>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {editable ? (
                            <>
                              {!ready ? (
                                <Btn size="xs" variant="outline" onClick={() => openContact(p)}><Mail className="size-3" /> Contact details</Btn>
                              ) : (
                                <>
                                  <Btn size="xs" onClick={() => outreach(p)} loading={busy === p.id}><Send className="size-3" /> Outreach</Btn>
                                  <Btn size="xs" variant="outline" onClick={() => openContact(p)}><Pencil className="size-3" /> Edit</Btn>
                                </>
                              )}
                              <Btn size="xs" variant="ghost" onClick={() => { setRejectFor(p); setRejectReason('') }}><X className="size-3" /> Reject</Btn>
                            </>
                          ) : null}
                        </div>
                      </Td>
                    </tr>
                  )
                })}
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
        Outreach requires a named contact with role, a verified work email and a phone number, all found on the company&apos;s own website. WhatsApp / mobile is stored when listed. Outreach respects the suppression list, the daily limit and your allowlist in test mode. The sample offer is 10 companies, once per customer.
      </Notice>

      <Modal open={!!contactFor} onClose={() => setContactFor(null)} title={`Contact details — ${contactFor?.companyName ?? ''}`}>
        <form onSubmit={saveContact} className="space-y-4">
          <Notice tone="warn">
            Only add details you verified on the company&apos;s own website. Outreach needs a named contact with role, a work email and a phone number; the agent never guesses them.
          </Notice>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact person">
              <Input value={contactForm.contactName} onChange={(e) => setContactForm((f) => ({ ...f, contactName: e.target.value }))} placeholder="Maria Keller" />
            </Field>
            <Field label="Role">
              <Input value={contactForm.contactRole} onChange={(e) => setContactForm((f) => ({ ...f, contactRole: e.target.value }))} placeholder="Geschäftsführerin" />
            </Field>
            <Field label="Work email">
              <Input type="email" value={contactForm.email} onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))} placeholder="contact@company.com" className="font-mono" />
            </Field>
            <Field label="Phone" hint="International format preferred">
              <Input type="tel" value={contactForm.phone} onChange={(e) => setContactForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+49 30 1234567" className="font-mono" />
            </Field>
            <Field label="WhatsApp" hint="Optional — only if listed">
              <Input type="tel" value={contactForm.whatsapp} onChange={(e) => setContactForm((f) => ({ ...f, whatsapp: e.target.value }))} placeholder="+49 170 1234567" className="font-mono" />
            </Field>
          </div>
          <Field label="Where you found it">
            <Textarea value={contactForm.sourceNote} onChange={(e) => setContactForm((f) => ({ ...f, sourceNote: e.target.value }))} rows={2} placeholder="e.g. Impressum page, checked 1 Jan" />
          </Field>
          <Btn type="submit" loading={busy === contactFor?.id}>Save contact details</Btn>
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
