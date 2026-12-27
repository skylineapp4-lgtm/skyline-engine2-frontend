'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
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

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'escalated', label: 'Escalated' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'closed', label: 'Closed' },
]

const CATEGORIES = [
  'payment_dispute', 'payment_amount_mismatch', 'duplicate_payment', 'refund_request', 'cancellation_request',
  'payment_verification_issue', 'payment_completion_help', 'customer_complaint', 'research_quality_issue',
  'research_failure', 'delivery_failure', 'missed_delivery_target', 'report_issue', 'unmatched_email',
  'delivery_failed_email', 'other',
]

export default function SupportPage() {
  const [status, setStatus] = useState('')
  const { data, error, isLoading, mutate } = useApi<{ cases: any[] }>(`/support-cases${status ? `?status=${status}` : ''}`, {}, 12_000)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ category: 'other', priority: 'normal', title: '', description: '' })
  const [busy, setBusy] = useState(false)

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api('/support-cases', { method: 'POST', body: form })
      toast.success('Case opened — assignment runs automatically')
      setOpen(false)
      setForm({ category: 'other', priority: 'normal', title: '', description: '' })
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Support cases"
        description="Payment exceptions, complaints, research and delivery failures all become tracked cases with assignment, escalation rules and compensation."
        action={<Btn size="sm" onClick={() => setOpen(true)}><Plus className="size-4" /> Open case</Btn>}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs tabs={STATUS_TABS} value={status} onChange={setStatus} />
      </div>
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading && !data ? <Loading /> : !data?.cases?.length ? (
          <Empty title="No support cases">Cases appear automatically for payment mismatches, delivery failures, quality gate failures and missed targets.</Empty>
        ) : (
          <Table>
            <thead><tr><Th>Case</Th><Th>Category</Th><Th>Priority</Th><Th>Status</Th><Th>Assigned</Th><Th>Last progress</Th></tr></thead>
            <tbody>
              {data.cases.map((c) => (
                <tr key={c.id} className="hover:bg-muted/30">
                  <Td>
                    <Link href={`/ceo/support/${c.id}`} className="block max-w-[300px] truncate text-[13.5px] font-medium text-brand hover:underline">{c.caseNumber} · {c.title}</Link>
                    <p className="text-[11.5px] text-muted-foreground">{c.customerName ?? 'No customer linked'}</p>
                  </Td>
                  <Td className="text-[12.5px] text-muted-foreground">{c.category.replace(/_/g, ' ')}</Td>
                  <Td><Badge tone={statusTone(c.priority)}>{c.priority}</Badge></Td>
                  <Td><StatusPill status={c.status} />{c.reopenedCount > 0 ? <span className="ml-1 text-[11px] text-muted-foreground">×{c.reopenedCount}</span> : null}</Td>
                  <Td className="text-[12.5px] text-foreground">{c.assignedToName ?? <span className="text-danger">Unassigned</span>}</Td>
                  <Td className="text-[12px] text-muted-foreground">{c.lastProgressAt ? new Date(c.lastProgressAt).toLocaleString() : '—'}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Open a support case">
        <form onSubmit={create} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" required>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
              </Select>
            </Field>
            <Field label="Priority" required>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {['low', 'normal', 'high', 'critical'].map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Field>
          <Field label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} /></Field>
          <Btn type="submit" loading={busy}>Open case & auto-assign</Btn>
        </form>
      </Modal>
    </div>
  )
}
