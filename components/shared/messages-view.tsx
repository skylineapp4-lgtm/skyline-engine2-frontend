'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Send } from 'lucide-react'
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
  Textarea,
  cn,
} from '@/components/ui-kit'

function timeAgo(ts: string): string {
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60_000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  if (h < 24) return `${h}h`
  return `${Math.floor(h / 24)}d`
}

export function MessagesView({ canStart }: { canStart: boolean }) {
  const { data: threadsData, error, isLoading, mutate: mutateThreads } = useApi<{ threads: any[] }>('/messages/threads', {}, 15_000)
  const { data: peopleData } = useApi<{ people: { id: string; name: string; role: string }[] }>('/messages/people')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [compose, setCompose] = useState('')
  const [sending, setSending] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [newKind, setNewKind] = useState<'direct' | 'group'>('direct')
  const [newPerson, setNewPerson] = useState('')
  const [groupTitle, setGroupTitle] = useState('')
  const [groupPeople, setGroupPeople] = useState<string[]>([])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const thread = params.get('thread')
    if (thread) setActiveId(thread)
  }, [])

  const { data: thread, mutate: mutateThread } = useApi<any>(activeId ? `/messages/threads/${activeId}` : null, {}, 8_000)

  useEffect(() => {
    if (activeId && thread) {
      api(`/messages/threads/${activeId}/read`, { method: 'POST', body: {} }).then(() => mutateThreads()).catch(() => undefined)
    }
  }, [activeId, thread?.messages?.length])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeId || !compose.trim()) return
    setSending(true)
    try {
      await api(`/messages/threads/${activeId}/messages`, { method: 'POST', body: { body: compose.trim() } })
      setCompose('')
      await mutateThread()
      await mutateThreads()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const createThread = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const result = newKind === 'direct'
        ? await api('/messages/threads', { method: 'POST', body: { otherUserId: newPerson } })
        : await api('/messages/threads/group', { method: 'POST', body: { title: groupTitle, participantIds: groupPeople } })
      setNewOpen(false)
      setNewPerson('')
      setGroupTitle('')
      setGroupPeople([])
      await mutateThreads()
      setActiveId(result.id)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const threads = threadsData?.threads ?? []

  return (
    <div>
      <PageHeader
        title="Direct messages"
        description={canStart ? 'Message employees directly or open a group thread.' : 'Threads started by the CEO appear here. Reply to stay in the loop.'}
        action={canStart ? (
          <Btn size="sm" onClick={() => setNewOpen(true)}><Plus className="size-4" /> New conversation</Btn>
        ) : undefined}
      />
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <Card className="h-fit overflow-hidden">
          {isLoading ? <Loading /> : threads.length === 0 ? (
            <Empty title="No conversations yet">{canStart ? 'Start a thread with an employee or a group.' : 'The CEO can start a thread with you.'}</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {threads.map((t) => (
                <li key={t.id}>
                  <button
                    onClick={() => setActiveId(t.id)}
                    className={cn('w-full px-4 py-3 text-left transition hover:bg-muted/60', activeId === t.id && 'bg-brand-soft/60')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-medium text-foreground">{t.title}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{t.lastMessageAt ? timeAgo(t.lastMessageAt) : ''}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <p className="truncate text-[12px] text-muted-foreground">{t.lastMessagePreview || 'No messages yet'}</p>
                      {t.unreadCount > 0 ? <span className="ml-auto shrink-0 rounded-full bg-brand px-1.5 font-mono text-[10px] font-semibold leading-4 text-white">{t.unreadCount}</span> : null}
                    </div>
                    {t.kind === 'group' ? <Badge tone="neutral" className="mt-1.5">Group · {t.participants.length}</Badge> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex min-h-[420px] flex-col">
          {!activeId ? (
            <Empty title="Select a conversation">Choose a thread on the left to read and reply.</Empty>
          ) : !thread ? (
            <Loading />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">{thread.title}</h2>
                  <p className="text-[12px] text-muted-foreground">{thread.participants.map((p: any) => p.name).join(', ')}</p>
                </div>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 thin-scroll">
                {thread.messages.map((m: any) => (
                  <div key={m.id} className={cn('flex', m.senderRole === 'CEO' ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-[80%] rounded-xl px-3.5 py-2 text-[13.5px] leading-5', m.senderRole === 'CEO' ? 'bg-navy text-sidebar-foreground' : 'border border-border bg-muted text-foreground')}>
                      <p className="mb-0.5 text-[10.5px] font-medium uppercase tracking-wider opacity-70">{m.senderName} · {timeAgo(m.createdAt)}</p>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={send} className="flex items-end gap-2 border-t border-border p-3">
                <Textarea value={compose} onChange={(e) => setCompose(e.target.value)} placeholder="Write a message…" className="min-h-11 flex-1" rows={1} />
                <Btn type="submit" loading={sending} disabled={!compose.trim()}><Send className="size-4" /> Send</Btn>
              </form>
            </>
          )}
        </Card>
      </div>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New conversation">
        <form onSubmit={createThread} className="space-y-4">
          <div className="flex gap-2">
            <Btn type="button" size="sm" variant={newKind === 'direct' ? 'primary' : 'outline'} onClick={() => setNewKind('direct')}>Direct message</Btn>
            <Btn type="button" size="sm" variant={newKind === 'group' ? 'primary' : 'outline'} onClick={() => setNewKind('group')}>Group</Btn>
          </div>
          {newKind === 'direct' ? (
            <Field label="Person" required>
              <Select value={newPerson} onChange={(e) => setNewPerson(e.target.value)} required>
                <option value="">Select…</option>
                {(peopleData?.people ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.role.replace(/_/g, ' ')})</option>
                ))}
              </Select>
            </Field>
          ) : (
            <>
              <Field label="Group title" required>
                <Input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} placeholder="Support standup" required />
              </Field>
              <Field label="Participants" hint="Select one or more employees." required>
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-border p-2 thin-scroll">
                  {(peopleData?.people ?? []).map((p) => (
                    <label key={p.id} className="flex items-center gap-2 rounded px-1.5 py-1 text-[13px] hover:bg-muted">
                      <input
                        type="checkbox"
                        checked={groupPeople.includes(p.id)}
                        onChange={(e) => setGroupPeople((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)))}
                      />
                      {p.name} <span className="text-muted-foreground">({p.role.replace(/_/g, ' ')})</span>
                    </label>
                  ))}
                </div>
              </Field>
            </>
          )}
          <Btn type="submit" className="w-full">Open conversation</Btn>
        </form>
      </Modal>
    </div>
  )
}
