'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Bot, MessageSquare, Pause, Play, Plus, Send } from 'lucide-react'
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
  PageHeader,
  Select,
  StatusPill,
  Tabs,
  Textarea,
  cn,
  statusTone,
} from '@/components/ui-kit'

const TASK_TYPES = [
  { value: 'custom', label: 'Free-form instruction (advisory)' },
  { value: 'prospecting.run', label: 'Run prospecting (10 companies)' },
  { value: 'support.triage', label: 'Triage unassigned support cases' },
  { value: 'manager.brief', label: 'Produce operational brief' },
]

export default function AgentsPage() {
  const { data, error, isLoading, mutate } = useApi<{ agents: any[] }>('/agents', {}, 15_000)
  const { data: dash, mutate: mutateDash } = useApi<any>('/dashboard', {}, 20_000)
  const { data: tasksData, mutate: mutateTasks } = useApi<{ tasks: any[] }>('/agent-tasks', {}, 15_000)
  const [selected, setSelected] = useState<string | null>(null)
  const [tab, setTab] = useState('chat')
  const [composer, setComposer] = useState('')
  const [chatBusy, setChatBusy] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const agents = data?.agents ?? []
  const current = agents.find((a) => a.key === selected) ?? null
  const { data: chatData, mutate: mutateChat } = useApi<{ messages: any[] }>(selected && tab === 'chat' ? `/agents/${selected}/messages` : null, {}, 10_000)
  const { data: runsData } = useApi<{ runs: any[] }>(selected ? `/agents/${selected}/runs` : null, {}, 20_000)

  useEffect(() => {
    if (!selected && agents.length) setSelected(agents[0].key)
  }, [agents, selected])

  useEffect(() => {
    if (tab === 'chat') chatEndRef.current?.scrollIntoView({ block: 'end' })
  }, [chatData?.messages?.length, tab, selected])

  const togglePause = async (agent: any) => {
    try {
      await api(`/agents/${agent.key}/${agent.status === 'paused' ? 'resume' : 'pause'}`, { method: 'POST', body: {} })
      toast.success(`${agent.name} ${agent.status === 'paused' ? 'resumed' : 'paused'}`)
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const globalPause = async (pause: boolean) => {
    try {
      await api(`/system/ai/${pause ? 'pause' : 'resume'}`, { method: 'POST', body: {} })
      toast.success(pause ? 'All AI operations paused' : 'AI operations resumed')
      mutateDash()
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected || !composer.trim()) return
    setChatBusy(true)
    try {
      await api(`/agents/${selected}/chat`, { method: 'POST', body: { message: composer.trim() } })
      setComposer('')
      await mutateChat()
    } catch (err) {
      toast.error(errorMessage(err))
      await mutateChat()
    } finally {
      setChatBusy(false)
    }
  }

  if (isLoading && !data) return <Loading label="Loading agents" />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI agents"
        description="The six-agent workforce. Inspect readiness, talk directly to any agent, edit instructions, assign tasks and review every run."
        action={
          dash?.aiOperationsPaused ? (
            <Btn size="sm" variant="primary" onClick={() => globalPause(false)}><Play className="size-3.5" /> Resume all AI operations</Btn>
          ) : (
            <Btn size="sm" variant="danger" onClick={() => globalPause(true)}><Pause className="size-3.5" /> Pause all AI operations</Btn>
          )
        }
      />

      {dash?.aiOperationsPaused ? (
        <ErrorBox>AI operations are paused globally. Agents will refuse new runs until you resume them.</ErrorBox>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <button
            key={agent.key}
            onClick={() => setSelected(agent.key)}
            className={cn(
              'rounded-xl border bg-card p-4 text-left shadow-[0_1px_2px_rgba(13,26,43,0.04)] transition hover:border-brand/40',
              selected === agent.key ? 'border-brand ring-2 ring-brand/15' : 'border-border',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={cn('flex size-8 items-center justify-center rounded-md', agent.health?.ready ? 'bg-brand-soft text-brand' : 'bg-signal-soft text-signal')}>
                  <Bot className="size-4" />
                </span>
                <div>
                  <p className="text-[14px] font-semibold leading-5 text-foreground">{agent.name}</p>
                  <p className="text-[11.5px] text-muted-foreground">{agent.role}</p>
                </div>
              </div>
              <StatusPill status={agent.status} />
            </div>
            <p className="mt-3 line-clamp-2 text-[12.5px] leading-5 text-muted-foreground">{agent.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Badge tone={agent.health?.ready ? 'ok' : 'warn'}>{agent.health?.ready ? 'ready' : 'not ready'}</Badge>
              <Badge tone="neutral" className="font-mono">{agent.model || 'no model'}</Badge>
              <Badge tone="neutral">{agent.modelEnvVar}</Badge>
            </div>
            {!agent.health?.ready ? <p className="mt-2 text-[11.5px] leading-4 text-signal">{agent.health?.reasons?.join('; ')}</p> : null}
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Last run: {agent.lastRunAt ? new Date(agent.lastRunAt).toLocaleString() : 'never'}</span>
              <Btn
                type="button"
                size="xs"
                variant="outline"
                onClick={(e) => { e.stopPropagation(); togglePause(agent) }}
              >
                {agent.status === 'paused' ? <Play className="size-3" /> : <Pause className="size-3" />}
                {agent.status === 'paused' ? 'Resume' : 'Pause'}
              </Btn>
            </div>
          </button>
        ))}
      </div>

      {current ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <Card className="flex h-[560px] flex-col">
            <CardHeader
              eyebrow="Direct line"
              title={`Talk to ${current.name}`}
              description="CEO-only. Agent answers with its scoped view of live operations; it cannot take privileged actions from chat."
              action={<Tabs tabs={[{ key: 'chat', label: 'Chat' }, { key: 'config', label: 'Instructions' }]} value={tab} onChange={setTab} />}
            />
            {tab === 'chat' ? (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 thin-scroll">
                  {!chatData?.messages?.length ? (
                    <Empty title="No messages yet">
                      Ask for a status, request a plan, or hand over an instruction. Example: “Summarise what needs my attention right now.”
                    </Empty>
                  ) : (
                    chatData.messages.map((m: any) => (
                      <div key={m._id} className={cn('flex', m.direction === 'user' ? 'justify-end' : 'justify-start')}>
                        <div className={cn('max-w-[85%] rounded-xl px-3.5 py-2 text-[13px] leading-5', m.direction === 'user' ? 'bg-navy text-sidebar-foreground' : 'border border-border bg-muted text-foreground')}>
                          <p className="mb-0.5 text-[10px] uppercase tracking-wider opacity-60">{m.direction === 'user' ? 'You' : current.name} · {new Date(m.createdAt).toLocaleTimeString()}</p>
                          <p className="whitespace-pre-wrap">{m.content}</p>
                          {m.model ? <p className="mt-1 font-mono text-[10px] opacity-50">{m.model}</p> : null}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={sendChat} className="flex items-end gap-2 border-t border-border p-3">
                  <Textarea value={composer} onChange={(e) => setComposer(e.target.value)} rows={2} placeholder={`Message ${current.name}…`} className="flex-1" />
                  <Btn type="submit" loading={chatBusy} disabled={!composer.trim()}><MessageSquare className="size-4" /> Send</Btn>
                </form>
              </>
            ) : (
              <AgentConfig agent={current} onSaved={() => mutate()} />
            )}
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader eyebrow="Delegation" title="Assign a task" />
              <TaskForm agentKey={current.key} onCreated={() => { mutateTasks(); toast.success('Task queued') }} />
            </Card>
            <Card>
              <CardHeader eyebrow="Work review" title="Recent runs" />
              {runsData?.runs?.length ? (
                <ul className="max-h-60 divide-y divide-border overflow-y-auto thin-scroll">
                  {runsData.runs.map((r: any) => (
                    <li key={r._id} className="px-4 py-2 text-[12.5px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11.5px] text-foreground">{r.taskType}</span>
                        <Badge tone={r.status === 'succeeded' ? 'ok' : r.status === 'failed' ? 'danger' : 'warn'}>{r.status}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                        {new Date(r.createdAt).toLocaleString()} · {r.durationMs ? `${Math.round(r.durationMs / 1000)}s` : '—'} {r.error ? `· ${r.error}` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : <Empty title="No runs yet" />}
            </Card>
          </div>
        </div>
      ) : null}

      <Card>
        <CardHeader eyebrow="Task queue" title="Assigned tasks" description="Tasks run through the worker. Free-form instructions return an advisory plan only — they never execute privileged actions." />
        {tasksData?.tasks?.length ? (
          <ul className="divide-y divide-border">
            {tasksData.tasks.map((t: any) => (
              <li key={t._id} className="px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="navy">{t.agentKey.replace(/_/g, ' ')}</Badge>
                    <span className="text-[13.5px] font-medium text-foreground">{t.title}</span>
                    <Badge tone={statusTone(t.status)}>{t.status.replace(/_/g, ' ')}</Badge>
                    <Badge tone={statusTone(t.priority)}>{t.priority}</Badge>
                  </div>
                  <span className="text-[11.5px] text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</span>
                </div>
                {t.error ? <p className="mt-1 text-[12px] text-danger">{t.error}</p> : null}
                {t.result?.reply ? <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-5 text-muted-foreground">{t.result.reply}</p> : null}
                {t.result && !t.result.reply ? <p className="mt-1 font-mono text-[11.5px] text-muted-foreground">{JSON.stringify(t.result).slice(0, 240)}</p> : null}
              </li>
            ))}
          </ul>
        ) : <Empty title="No tasks assigned yet">Use “Assign a task” to hand work to an agent.</Empty>}
      </Card>
    </div>
  )
}

function AgentConfig({ agent, onSaved }: { agent: any; onSaved: () => void }) {
  const [instructions, setInstructions] = useState(agent.instructions)
  const [modelOverride, setModelOverride] = useState(agent.modelOverride ?? '')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setInstructions(agent.instructions)
    setModelOverride(agent.modelOverride ?? '')
  }, [agent.key, agent.instructions, agent.modelOverride])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api(`/agents/${agent.key}`, { method: 'PATCH', body: { instructions, modelOverride } })
      toast.success(`${agent.name} updated`)
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 thin-scroll">
      <div className="grid gap-2 text-[12px] sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-muted/50 p-2.5"><p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Allowed tools</p><p className="mt-1 break-words text-foreground">{agent.allowedTools.join(', ')}</p></div>
        <div className="rounded-lg border border-border bg-muted/50 p-2.5"><p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Denied actions</p><p className="mt-1 break-words text-foreground">{agent.deniedActions.join(', ')}</p></div>
      </div>
      <Field label="Instructions" hint={`Version ${agent.instructionsVersion} · edits are versioned and audited.`}>
        <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={12} className="font-mono text-[12px] leading-5" required />
      </Field>
      <Field label="Model override" hint={`Leave blank to use ${agent.modelEnvVar}.`}>
        <Input value={modelOverride} onChange={(e) => setModelOverride(e.target.value)} className="font-mono" placeholder={agent.model || 'provider/model'} />
      </Field>
      <Btn type="submit" loading={busy}>Save instructions</Btn>
    </form>
  )
}

function TaskForm({ agentKey, onCreated }: { agentKey: string; onCreated: () => void }) {
  const [type, setType] = useState('custom')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api(`/agents/${agentKey}/tasks`, { method: 'POST', body: { type, title, description } })
      setTitle('')
      setDescription('')
      onCreated()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3 px-4 py-4 sm:px-5">
      <Field label="Task type" required>
        <Select value={type} onChange={(e) => setType(e.target.value)}>
          {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </Select>
      </Field>
      <Field label="Title" required>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Review stale support cases" required />
      </Field>
      <Field label="Instructions">
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional detail for the agent" rows={3} />
      </Field>
      <Btn type="submit" loading={busy} disabled={!title.trim()}><Plus className="size-4" /> Queue task</Btn>
    </form>
  )
}
