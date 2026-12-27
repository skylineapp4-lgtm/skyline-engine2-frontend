'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Check, Plus, RefreshCw, X } from 'lucide-react'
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
  Tabs,
  Textarea,
} from '@/components/ui-kit'

const PRIORITIES = ['low', 'normal', 'high', 'critical']

export default function CompensationPage() {
  const [tab, setTab] = useState('reports')
  const { data: reportsData, error: repErr, isLoading: repLoading, mutate: mutateReports } = useApi<{ reports: any[] }>('/compensation/reports', {}, 20_000)
  const { data: ratesData, mutate: mutateRates } = useApi<any>('/compensation/rates')
  const today = new Date()
  const [periodStart, setPeriodStart] = useState(new Date(today.getTime() - 30 * 24 * 3600_000).toISOString().slice(0, 10))
  const [periodEnd, setPeriodEnd] = useState(today.toISOString().slice(0, 10))
  const [generating, setGenerating] = useState(false)
  const [rateOpen, setRateOpen] = useState(false)
  const [rateName, setRateName] = useState('Standard support rate')
  const [currency, setCurrency] = useState('USD')
  const [amounts, setAmounts] = useState<Record<string, string>>({ low: '2', normal: '5', high: '10', critical: '20' })
  const [penalty, setPenalty] = useState('2')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [decisionFor, setDecisionFor] = useState<{ report: any; decision: 'approved' | 'rejected' } | null>(null)
  const [decisionNote, setDecisionNote] = useState('')

  const generate = async () => {
    setGenerating(true)
    try {
      const result = await api('/compensation/reports/generate', {
        method: 'POST',
        body: { periodStart: new Date(`${periodStart}T00:00:00Z`).toISOString(), periodEnd: new Date(`${periodEnd}T23:59:59Z`).toISOString() },
      })
      toast.success(`Generated ${result.reports.length} draft report(s) from ${result.rateName}`)
      mutateReports()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setGenerating(false)
    }
  }

  const createRate = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusyId('rate')
    try {
      const rules = PRIORITIES.map((p) => ({ priority: p, amountMinor: Math.round(Number(amounts[p] ?? 0) * 100) }))
      await api('/compensation/rates', { method: 'POST', body: { name: rateName, currency, rules, reopenPenaltyMinor: Math.round(Number(penalty) * 100) } })
      toast.success('New active rate saved — previous rate archived')
      setRateOpen(false)
      mutateRates()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  const decide = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!decisionFor) return
    setBusyId(decisionFor.report._id)
    try {
      await api(`/compensation/reports/${decisionFor.report._id}/${decisionFor.decision === 'approved' ? 'approve' : 'reject'}`, { method: 'POST', body: { note: decisionNote } })
      toast.success(`Report ${decisionFor.decision}`)
      setDecisionFor(null)
      setDecisionNote('')
      mutateReports()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Compensation"
        description="Rates are set by the CEO. Reports are drafted from resolved support cases (with reopen penalties) by the Central AI Manager and only take effect when you approve them."
        action={<Btn size="sm" variant="outline" onClick={() => setRateOpen(true)}><Plus className="size-4" /> New rate</Btn>}
      />
      <Tabs tabs={[{ key: 'reports', label: 'Reports' }, { key: 'rates', label: 'Rates' }]} value={tab} onChange={setTab} />

      {tab === 'reports' ? (
        <>
          <Card>
            <CardHeader eyebrow="Calculate" title="Generate draft reports for a period" description="Includes cases resolved in the period; reopened cases carry the configured penalty." />
            <div className="flex flex-wrap items-end gap-3 px-4 py-4 sm:px-5">
              <Field label="Period start"><Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} /></Field>
              <Field label="Period end"><Input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} /></Field>
              <Btn onClick={generate} loading={generating}><RefreshCw className="size-4" /> Generate drafts</Btn>
            </div>
          </Card>
          {repErr ? <ErrorBox>{errorMessage(repErr)}</ErrorBox> : null}
          {repLoading && !reportsData ? <Loading /> : !reportsData?.reports?.length ? (
            <Card><Empty title="No compensation reports yet">Pick a period and generate drafts once employees have resolved cases.</Empty></Card>
          ) : (
            <div className="space-y-3">
              {reportsData.reports.map((r: any) => (
                <Card key={r._id}>
                  <CardHeader
                    eyebrow={`${new Date(r.periodStart).toLocaleDateString()} – ${new Date(r.periodEnd).toLocaleDateString()}`}
                    title={`${r.employeeName} · ${formatMoney(r.totalMinor, r.currency)}`}
                    description={`${r.lines?.length ?? 0} case(s) · calculated by ${r.calculatedBy}${r.approvedBy ? ` · decided by ${r.approvedBy}` : ''}${r.decisionNote ? ` · ${r.decisionNote}` : ''}`}
                    action={
                      r.status === 'draft' ? (
                        <div className="flex gap-1.5">
                          <Btn size="xs" onClick={() => { setDecisionFor({ report: r, decision: 'approved' }); setDecisionNote('') }}><Check className="size-3.5" /> Approve</Btn>
                          <Btn size="xs" variant="outline" onClick={() => { setDecisionFor({ report: r, decision: 'rejected' }); setDecisionNote('') }}><X className="size-3.5" /> Reject</Btn>
                        </div>
                      ) : <StatusPill status={r.status} />
                    }
                  />
                  <ul className="divide-y divide-border">
                    {(r.lines ?? []).map((l: any, i: number) => (
                      <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-[12.5px] sm:px-5">
                        <span className="min-w-0"><span className="font-mono text-muted-foreground">{l.caseNumber}</span> · {l.title} <Badge tone="neutral" className="ml-1">{l.priority}</Badge></span>
                        <span className="font-mono">{formatMoney(l.amountMinor, r.currency)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          {!ratesData?.rates?.length ? <Card><Empty title="No rates configured">Create a rate so compensation drafts can be calculated.</Empty></Card> : ratesData.rates.map((r: any) => (
            <Card key={r._id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[14.5px] font-semibold text-foreground">{r.name}</p>
                  <p className="text-[12px] text-muted-foreground">Effective {new Date(r.effectiveAt).toLocaleString()} · approved by {r.approvedBy} · penalty per reopen {formatMoney(r.reopenPenaltyMinor, r.currency)}</p>
                </div>
                <StatusPill status={r.status} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {r.rules.map((rule: any) => (
                  <div key={rule.priority} className="rounded-md border border-border bg-muted/40 px-3 py-2">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{rule.priority}</p>
                    <p className="font-mono text-[14px] font-semibold">{formatMoney(rule.amountMinor, r.currency)}</p>
                  </div>
                ))}
              </div>
              {r.notes ? <p className="mt-2 text-[12.5px] text-muted-foreground">{r.notes}</p> : null}
            </Card>
          ))}
        </div>
      )}

      <Notice tone="neutral">Compensation reports are drafts. Nothing is owed or payable until you approve. Employees see only their own reports.</Notice>

      <Modal open={rateOpen} onClose={() => setRateOpen(false)} title="New compensation rate">
        <form onSubmit={createRate} className="space-y-4">
          <Field label="Rate name" required><Input value={rateName} onChange={(e) => setRateName(e.target.value)} required /></Field>
          <Field label="Currency" required>
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'NGN'].map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PRIORITIES.map((p) => (
              <Field key={p} label={p} required>
                <Input type="number" min="0" step="0.01" value={amounts[p]} onChange={(e) => setAmounts({ ...amounts, [p]: e.target.value })} className="font-mono" required />
              </Field>
            ))}
          </div>
          <Field label="Reopen penalty (major units)" hint="Subtracted per reopened case from the base amount.">
            <Input type="number" min="0" step="0.01" value={penalty} onChange={(e) => setPenalty(e.target.value)} className="font-mono" />
          </Field>
          <Notice tone="warn">Saving archives the current active rate. Draft reports already generated keep their snapshot.</Notice>
          <Btn type="submit" loading={busyId === 'rate'}>Save active rate</Btn>
        </form>
      </Modal>

      <Modal open={!!decisionFor} onClose={() => setDecisionFor(null)} title={`${decisionFor?.decision === 'approved' ? 'Approve' : 'Reject'} compensation report`}>
        <form onSubmit={decide} className="space-y-4">
          <p className="text-[13px] text-muted-foreground">{decisionFor?.report.employeeName} · {formatMoney(decisionFor?.report.totalMinor, decisionFor?.report.currency)}</p>
          <Field label="Note" hint={decisionFor?.decision === 'rejected' ? 'Required when rejecting.' : undefined} required={decisionFor?.decision === 'rejected'}>
            <Textarea value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} rows={2} required={decisionFor?.decision === 'rejected'} />
          </Field>
          <Btn type="submit" variant={decisionFor?.decision === 'rejected' ? 'danger' : 'primary'} loading={busyId === decisionFor?.report?._id}>
            {decisionFor?.decision === 'approved' ? 'Approve report' : 'Reject report'}
          </Btn>
        </form>
      </Modal>
    </div>
  )
}
