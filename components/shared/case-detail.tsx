'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { AlertTriangle, CheckCircle2, MessageSquare, Send } from 'lucide-react'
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
  KeyVal,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Select,
  StatusPill,
  Textarea,
  statusTone,
} from '@/components/ui-kit'

function fmt(ts: string | null | undefined): string {
  return ts ? new Date(ts).toLocaleString() : '—'
}

export function CaseDetail({ caseId, mode }: { caseId: string; mode: 'ceo' | 'employee' }) {
  const { data: c, error, isLoading, mutate } = useApi<any>(`/support-cases/${caseId}`, {}, 10_000)
  const isCeo = mode === 'ceo'
  const { data: assignees } = useApi<{ employees: any[]; eligible: any[] }>(isCeo ? '/support-cases/assignees' : null)
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [reply, setReply] = useState('')
  const [resolveSummary, setResolveSummary] = useState('')
  const [resolveOutcome, setResolveOutcome] = useState('')
  const [modal, setModal] = useState<null | 'reopen' | 'escalate' | 'assign' | 'close'>(null)
  const [modalText, setModalText] = useState('')
  const [assignTo, setAssignTo] = useState('')

  const act = async (key: string, path: string, body: any, success: string) => {
    setBusy(key)
    try {
      await api(path, { method: 'POST', body })
      toast.success(success)
      mutate()
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    } finally {
      setBusy(null)
    }
  }

  if (isLoading && !c) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  if (!c) return null

  const closed = ['resolved', 'closed'].includes(c.status)
  const linked = c.linked ?? {}

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${c.caseNumber} · ${c.title}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusPill status={c.status} />
            <Badge tone={statusTone(c.priority)}>{c.priority}</Badge>
            <span>{c.category.replace(/_/g, ' ')}</span>
            {c.reopenedCount > 0 ? <Badge tone="warn">reopened ×{c.reopenedCount}</Badge> : null}
          </span>
        }
        action={
          <>
            {isCeo && !closed ? (
              <Btn size="sm" variant="outline" onClick={() => { setModal('assign'); setModalText(''); setAssignTo(String(c.assignedTo ?? '')) }}>Assign / reassign</Btn>
            ) : null}
            {isCeo && c.status === 'resolved' ? (
              <Btn size="sm" onClick={() => act('close', `/support-cases/${caseId}/close`, {}, 'Case closed')} loading={busy === 'close'}>Close case</Btn>
            ) : null}
            {closed ? (
              <Btn size="sm" variant="outline" onClick={() => { setModal('reopen'); setModalText('') }}>Reopen</Btn>
            ) : (
              <Btn size="sm" variant="ghost" onClick={() => { setModal('escalate'); setModalText('') }}><AlertTriangle className="size-3.5" /> Escalate</Btn>
            )}
          </>
        }
      />
      <p className="-mt-2 text-[12.5px]">
        <Link href={isCeo ? '/ceo/support' : '/employee/cases'} className="text-muted-foreground hover:text-foreground">← {isCeo ? 'All support cases' : 'My cases'}</Link>
      </p>

      {closed ? (
        <Notice tone="ok">
          <strong>Resolved {fmt(c.resolvedAt)}</strong> — {c.resolutionSummary}{c.customerOutcome ? ` · Outcome: ${c.customerOutcome}` : ''}
        </Notice>
      ) : null}
      {c.status === 'escalated' ? <Notice tone="danger">Escalated to the CEO.{c.escalationHistory?.length ? ` Reason: ${c.escalationHistory[c.escalationHistory.length - 1].reason}` : ''}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Issue" title="Description" />
            <div className="px-4 py-4 sm:px-5">
              <p className="whitespace-pre-wrap text-[13.5px] leading-6 text-foreground">{c.description || '—'}</p>
              {c.reopenReason && closed ? <p className="mt-2 text-[12.5px] text-muted-foreground">Last reopen reason: {c.reopenReason}</p> : null}
            </div>
          </Card>

          <Card>
            <CardHeader eyebrow="Activity" title={`Case history (${c.events?.length ?? 0})`} />
            {!c.events?.length ? <Empty title="No events" /> : (
              <ol className="space-y-0 px-4 py-4 sm:px-5">
                {c.events.map((e: any, i: number) => (
                  <li key={e._id ?? i} className="relative border-l border-border pb-4 pl-4 last:pb-0">
                    <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full border-2 border-card bg-brand" />
                    <p className="text-[12.5px] font-medium text-foreground">{e.type.replace(/_/g, ' ')} <span className="font-normal text-muted-foreground">· {e.actor?.name || e.actor?.type} · {fmt(e.createdAt)}</span></p>
                    {e.text ? <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-5 text-foreground">{e.text}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {!closed ? (
            <Card>
              <CardHeader eyebrow="Work the case" title="Notes, resolution & customer reply" />
              <div className="space-y-5 px-4 py-4 sm:px-5">
                <div className="flex flex-wrap gap-1.5">
                  {(['in_progress', 'waiting_for_customer', 'waiting_for_internal_action'] as const).map((s) => (
                    <Btn key={s} size="xs" variant="outline" disabled={c.status === s || busy === s} loading={busy === s} onClick={() => act(s, `/support-cases/${caseId}/status`, { status: s }, `Status set to ${s.replace(/_/g, ' ')}`)}>
                      {s.replace(/_/g, ' ')}
                    </Btn>
                  ))}
                </div>
                <div>
                  <Field label="Add an internal note">
                    <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="What did you find or do?" />
                  </Field>
                  <div className="mt-2 flex justify-end">
                    <Btn size="sm" variant="outline" loading={busy === 'note'} disabled={!note.trim()} onClick={async () => { if (await act('note', `/support-cases/${caseId}/note`, { text: note }, 'Note added')) setNote('') }}>Add note</Btn>
                  </div>
                </div>
                {linked.customer ? (
                  <div>
                    <Field label={`Reply to customer (${linked.customer.email})`} hint="Goes through the same outbound guard as agent email.">
                      <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder="Write the customer response…" />
                    </Field>
                    <div className="mt-2 flex justify-end">
                      <Btn size="sm" loading={busy === 'reply'} disabled={!reply.trim()} onClick={async () => {
                        setBusy('reply')
                        try {
                          const result = await api(`/support-cases/${caseId}/reply`, { method: 'POST', body: { body: reply } })
                          if (result.status === 'sent') { toast.success('Reply sent to customer'); setReply('') }
                          else toast.warning(`Reply not sent: ${String(result.status).replace(/_/g, ' ')}${result.reason ? ` (${result.reason})` : ''}`)
                          mutate()
                        } catch (err) { toast.error(errorMessage(err)) } finally { setBusy(null) }
                      }}><MessageSquare className="size-3.5" /> Send reply</Btn>
                    </div>
                  </div>
                ) : null}
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <p className="mb-2 text-[13px] font-medium text-foreground">Resolve this case</p>
                  <div className="space-y-3">
                    <Field label="Resolution summary" required><Textarea value={resolveSummary} onChange={(e) => setResolveSummary(e.target.value)} rows={2} placeholder="What was done to fix the issue" /></Field>
                    <Field label="Customer outcome"><Textarea value={resolveOutcome} onChange={(e) => setResolveOutcome(e.target.value)} rows={2} placeholder="How the customer was left" /></Field>
                    <Btn size="sm" loading={busy === 'resolve'} disabled={!resolveSummary.trim()} onClick={() => act('resolve', `/support-cases/${caseId}/resolve`, { resolutionSummary: resolveSummary, customerOutcome: resolveOutcome }, 'Case resolved')}>
                      <CheckCircle2 className="size-3.5" /> Mark resolved
                    </Btn>
                  </div>
                </div>
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Assignment" title={c.assignedToName ?? 'Unassigned'} description={`${c.assignedBy ? `Set by ${c.assignedBy} · ` : ''}${fmt(c.assignedAt)}`} />
            <div className="px-4 py-4 sm:px-5">
              <dl>
                <KeyVal label="Category">{c.category.replace(/_/g, ' ')}</KeyVal>
                <KeyVal label="Priority">{c.priority}</KeyVal>
                <KeyVal label="Opened">{fmt(c.createdAt)}</KeyVal>
                <KeyVal label="Last progress">{fmt(c.lastProgressAt)}</KeyVal>
                <KeyVal label="Source">{c.createdBy}</KeyVal>
                <KeyVal label="Reopens">{c.reopenedCount}</KeyVal>
              </dl>
            </div>
          </Card>

          {linked.customer ? (
            <Card>
              <CardHeader eyebrow="Customer" title={linked.customer.name} description={<span className="font-mono">{linked.customer.email}</span>} />
              <div className="space-y-2 px-4 py-4 text-[13px] sm:px-5">
                {!isCeo && <p className="text-[12px] text-muted-foreground">Customer data is limited to what this case requires.</p>}
                {linked.conversation ? (
                  <Link href={isCeo ? `/ceo/conversations/${linked.conversation.id}` : '/employee/cases'} className="block rounded-md border border-border px-2.5 py-1.5 hover:bg-muted">
                    Conversation: {linked.conversation.subject} <StatusPill status={linked.conversation.status} />
                  </Link>
                ) : null}
                {linked.order ? (
                  <div className="rounded-md border border-border p-2.5 text-[12.5px]">
                    <p className="flex items-center justify-between gap-2">
                      <span>Order <span className="font-mono">{linked.order.orderNumber}</span></span>
                      <StatusPill status={linked.order.status} />
                    </p>
                    <p className="mt-1 text-muted-foreground">{linked.order.packageSnapshot?.name} · {formatMoney(linked.order.packageSnapshot?.amountMinor, linked.order.packageSnapshot?.currency)} · target {fmt(linked.order.dueAt)}</p>
                    {isCeo ? <Link href={`/ceo/orders/${linked.order._id}`} className="mt-1 inline-block text-brand hover:underline">Open order</Link> : null}
                  </div>
                ) : null}
                {linked.payment ? (
                  <div className="rounded-md border border-border p-2.5 text-[12.5px]">
                    <p className="font-mono">{linked.payment.reference}</p>
                    <p className="mt-0.5 text-muted-foreground">Verified {formatMoney(linked.payment.amountMinor, linked.payment.currency)} · {linked.payment.mode} · {fmt(linked.payment.verifiedAt)}</p>
                  </div>
                ) : null}
                {linked.paymentAttempt ? (
                  <div className="rounded-md border border-border p-2.5 text-[12.5px]">
                    <p className="font-mono">{linked.paymentAttempt.reference} <StatusPill status={linked.paymentAttempt.status} /></p>
                    <p className="mt-0.5 text-muted-foreground">Attempt {formatMoney(linked.paymentAttempt.amountMinor, linked.paymentAttempt.currency)}{linked.paymentAttempt.failureReason ? ` · ${linked.paymentAttempt.failureReason}` : ''}</p>
                  </div>
                ) : null}
                {linked.report ? <p className="rounded-md border border-border p-2.5 text-[12.5px]">Report: <StatusPill status={linked.report.status} /> {linked.report.error ? <span className="text-muted-foreground"> · {linked.report.error}</span> : null}</p> : null}
                {linked.researchJob ? <p className="rounded-md border border-border p-2.5 text-[12.5px]">Research: <StatusPill status={linked.researchJob.status} /> {linked.researchJob.error ? <span className="text-muted-foreground"> · {linked.researchJob.error}</span> : null}</p> : null}
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <Modal open={modal === 'assign'} onClose={() => setModal(null)} title="Assign case">
        <div className="space-y-4">
          <Field label="Employee" hint="Only active employees with support.handle and remaining capacity are eligible.">
            <Select value={assignTo} onChange={(e) => setAssignTo(e.target.value)}>
              <option value="">Auto-assign to least-loaded eligible employee</option>
              {(assignees?.employees ?? []).filter((e) => e.eligible).map((e) => (
                <option key={e.id} value={e.id}>{e.name} — {e.openCases} open case(s){e.inEligiblePool ? ' · eligible' : ' · at capacity'}</option>
              ))}
            </Select>
          </Field>
          <Field label="Reason"><Textarea value={modalText} onChange={(e) => setModalText(e.target.value)} rows={2} placeholder="Why this assignment?" /></Field>
          <Btn loading={busy === 'assign'} onClick={async () => {
            if (await act('assign', `/support-cases/${caseId}/assign`, { employeeId: assignTo || null, reason: modalText || undefined }, 'Case assigned')) setModal(null)
          }}>Assign case</Btn>
        </div>
      </Modal>

      <Modal open={modal === 'reopen'} onClose={() => setModal(null)} title="Reopen case">
        <div className="space-y-4">
          <Field label="Reason" required><Textarea value={modalText} onChange={(e) => setModalText(e.target.value)} rows={2} required /></Field>
          <Btn loading={busy === 'reopen'} disabled={!modalText.trim()} onClick={async () => { if (await act('reopen', `/support-cases/${caseId}/reopen`, { reason: modalText }, 'Case reopened')) setModal(null) }}>Reopen case</Btn>
        </div>
      </Modal>

      <Modal open={modal === 'escalate'} onClose={() => setModal(null)} title="Escalate to CEO">
        <div className="space-y-4">
          <Notice tone="warn">Escalation transfers the case to the CEO and alerts them immediately.</Notice>
          <Field label="Reason" required><Textarea value={modalText} onChange={(e) => setModalText(e.target.value)} rows={2} required /></Field>
          <Btn variant="danger" loading={busy === 'escalate'} disabled={!modalText.trim()} onClick={async () => { if (await act('escalate', `/support-cases/${caseId}/escalate`, { reason: modalText }, 'Case escalated to CEO')) setModal(null) }}><Send className="size-4" /> Escalate</Btn>
        </div>
      </Modal>
    </div>
  )
}
