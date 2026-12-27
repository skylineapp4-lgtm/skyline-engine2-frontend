'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import { Clock, Send, X } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import {
  Badge,
  Btn,
  Card,
  CardHeader,
  Empty,
  ErrorBox,
  Field,
  Loading,
  Modal,
  Notice,
  PageHeader,
  StatusPill,
  Textarea,
  cn,
  statusTone,
} from '@/components/ui-kit'

export default function ConversationDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { data: conv, error, isLoading, mutate } = useApi<any>(`/conversations/${id}`, {}, 8_000)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [simOpen, setSimOpen] = useState(false)
  const [simText, setSimText] = useState('')
  const [closeOpen, setCloseOpen] = useState(false)
  const [closeReason, setCloseReason] = useState('')

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('reply')
    try {
      const result = await api(`/conversations/${id}/reply`, { method: 'POST', body: { body: reply } })
      if (result.status === 'sent') toast.success('Reply sent')
      else toast.warning(`Reply not sent: ${String(result.status).replace(/_/g, ' ')}${result.reason ? ` (${result.reason})` : ''}`)
      setReply('')
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const followUp = async () => {
    setBusy('followup')
    try {
      await api(`/conversations/${id}/followup`, { method: 'POST', body: {} })
      toast.success('Follow-up queued — the agent will draft and send it if guards allow')
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const simulate = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('sim')
    try {
      await api(`/conversations/${id}/simulate-inbound`, { method: 'POST', body: { text: simText } })
      toast.success('Inbound email simulated — the agent will process it shortly')
      setSimOpen(false)
      setSimText('')
      setTimeout(() => mutate(), 4000)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const close = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('close')
    try {
      await api(`/conversations/${id}/close`, { method: 'POST', body: { reason: closeReason } })
      toast.success('Conversation closed')
      setCloseOpen(false)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  if (isLoading && !conv) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  if (!conv) return null

  return (
    <div className="space-y-5">
      <PageHeader
        title={conv.subject || 'Conversation'}
        description={<span className="inline-flex flex-wrap items-center gap-2"><StatusPill status={conv.status} /><span className="font-mono text-[12.5px]">{conv.participantEmail}</span>{conv.intent ? <Badge tone="neutral">intent: {conv.intent.replace(/_/g, ' ')}</Badge> : null}</span>}
        action={
          <>
            <Btn size="sm" variant="outline" onClick={followUp} loading={busy === 'followup'}><Clock className="size-3.5" /> Queue follow-up</Btn>
            <Btn size="sm" variant="outline" onClick={() => setSimOpen(true)}>Simulate inbound</Btn>
            <Btn size="sm" variant="ghost" onClick={() => setCloseOpen(true)}><X className="size-3.5" /> Close</Btn>
          </>
        }
      />
      <p className="-mt-2 text-[12.5px]"><Link href="/ceo/conversations" className="text-muted-foreground hover:text-foreground">← All conversations</Link></p>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="flex flex-col">
          <CardHeader eyebrow="Thread" title="Messages" description={`${conv.messages.length} message(s) · follow-ups ${conv.followUpCount}${conv.followUpStopReason ? ` · stopped: ${conv.followUpStopReason.replace(/_/g, ' ')}` : ''}`} />
          <div className="space-y-3 px-4 py-4 sm:px-5">
            {conv.messages.length === 0 ? <Empty title="No messages yet" /> : conv.messages.map((m: any) => (
              <div key={m._id} className={cn('flex', m.direction === 'outbound' ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[85%] rounded-xl border px-3.5 py-2.5 text-[13px] leading-5', m.direction === 'outbound' ? 'border-navy/20 bg-navy text-sidebar-foreground' : 'border-border bg-muted text-foreground')}>
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10.5px] uppercase tracking-wider opacity-70">
                    <span>{m.direction === 'outbound' ? 'Skyline' : m.from}</span>
                    <span>·</span>
                    <span>{new Date(m.createdAt).toLocaleString()}</span>
                    {m.purpose ? <span>· {m.purpose.replace(/_/g, ' ')}</span> : null}
                    {m.agentKey ? <span>· {m.agentKey} agent</span> : null}
                  </div>
                  {m.subject ? <p className="mb-1 font-medium">{m.subject}</p> : null}
                  <p className="whitespace-pre-wrap">{m.bodyText}</p>
                  {m.status !== 'sent' && m.status !== 'received' ? (
                    <p className="mt-1.5 text-[11px] font-medium text-signal">not sent: {m.status.replace(/_/g, ' ')}{m.error ? ` — ${m.error}` : ''}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={sendReply} className="border-t border-border p-3">
            <Field label="Reply as Skyline AI">
              <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder="Write a reply…" />
            </Field>
            <div className="mt-2 flex justify-end">
              <Btn type="submit" loading={busy === 'reply'} disabled={!reply.trim()}><Send className="size-4" /> Send reply</Btn>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Customer" title={conv.customer?.name ?? 'Unknown'} />
            <div className="space-y-2 px-4 py-4 text-[13px] sm:px-5">
              <p className="font-mono text-[12px] text-muted-foreground">{conv.customer?.email}</p>
              {conv.customer ? (
                <p>Sample: {conv.customer.sampleUsed ? <Badge tone="ok">sent</Badge> : <Badge tone="neutral">not used</Badge>}</p>
              ) : null}
              {conv.deal ? (
                <p className="rounded-md border border-border p-2.5 text-[12.5px]">
                  Deal: <StatusPill status={conv.deal.status} />
                  {conv.deal.agreedPrice?.amountMinor != null ? <span className="mt-1 block font-mono text-[12px] text-muted-foreground">{conv.deal.agreedPrice.packageName} · {conv.deal.agreedPrice.amountMinor / 100} {conv.deal.agreedPrice.currency}</span> : null}
                </p>
              ) : null}
              {conv.order ? (
                <Link href={`/ceo/orders/${conv.order.id}`} className="block rounded-md border border-border p-2.5 text-[12.5px] hover:bg-muted">
                  Order <span className="font-mono text-brand">{conv.order.orderNumber}</span> <StatusPill status={conv.order.status} />
                </Link>
              ) : null}
              {conv.supportCase ? (
                <Link href={`/ceo/support/${conv.supportCase.id}`} className="block rounded-md border border-border p-2.5 text-[12.5px] hover:bg-muted">
                  Case {conv.supportCase.caseNumber} <StatusPill status={conv.supportCase.status} />
                </Link>
              ) : null}
            </div>
          </Card>
          <Notice tone="neutral">
            The Conversation Agent checks opt-outs, complaints, sales readiness and sample requests on every inbound email. Escalations open support cases assigned to eligible employees.
          </Notice>
        </div>
      </div>

      <Modal open={simOpen} onClose={() => setSimOpen(false)} title="Simulate an inbound customer email (testing)">
        <form onSubmit={simulate} className="space-y-4">
          <Notice tone="warn">This injects a message from {conv.participantEmail} into the thread without real email. In test mode, outgoing replies are still subject to the allowlist.</Notice>
          <Field label="Customer message" required>
            <Textarea value={simText} onChange={(e) => setSimText(e.target.value)} rows={4} required placeholder="e.g. Tell me more about the 10-company sample" />
          </Field>
          <Btn type="submit" loading={busy === 'sim'}>Inject message</Btn>
        </form>
      </Modal>

      <Modal open={closeOpen} onClose={() => setCloseOpen(false)} title="Close conversation">
        <form onSubmit={close} className="space-y-4">
          <Field label="Reason"><Textarea value={closeReason} onChange={(e) => setCloseReason(e.target.value)} rows={2} placeholder="Resolved / not interested / other" /></Field>
          <Btn type="submit" variant="danger" loading={busy === 'close'}>Close conversation</Btn>
        </form>
      </Modal>
    </div>
  )
}
