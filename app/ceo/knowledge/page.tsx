'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, RotateCcw } from 'lucide-react'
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
  Tabs,
  Textarea,
} from '@/components/ui-kit'

const MEMORY_LAYERS = ['business', 'agent', 'customer', 'prospect', 'order', 'support']
const MEMORY_TYPES = ['verified_fact', 'source_observation', 'ai_interpretation', 'hypothesis', 'human_policy']

export default function KnowledgePage() {
  const [tab, setTab] = useState('policies')
  const { data: polData, error: polErr, isLoading: polLoading, mutate: mutatePolicies } = useApi<{ policies: any[] }>('/policies?all=1')
  const { data: memData, error: memErr, isLoading: memLoading, mutate: mutateMemory } = useApi<{ records: any[] }>('/memory')
  const [policyModal, setPolicyModal] = useState<{ key: string; title: string; content: string } | null>(null)
  const [memoryOpen, setMemoryOpen] = useState(false)
  const [memForm, setMemForm] = useState({ layer: 'business', type: 'verified_fact', content: '', source: '' })
  const [busy, setBusy] = useState<string | null>(null)

  const grouped = useMemo(() => {
    const map = new Map<string, any[]>()
    for (const p of polData?.policies ?? []) {
      map.set(p.key, [...(map.get(p.key) ?? []), p])
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [polData])

  const publishPolicy = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!policyModal) return
    setBusy('policy')
    try {
      await api('/policies', { method: 'POST', body: { key: policyModal.key, title: policyModal.title, content: policyModal.content } })
      toast.success(`Published new version of ${policyModal.key}`)
      setPolicyModal(null)
      mutatePolicies()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const rollback = async (key: string, version: number) => {
    setBusy(`rb-${key}-${version}`)
    try {
      await api(`/policies/${key}/rollback`, { method: 'POST', body: { version } })
      toast.success(`Rolled back ${key} to v${version}`)
      mutatePolicies()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const addMemory = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('memory')
    try {
      await api('/memory', { method: 'POST', body: memForm })
      toast.success('Memory record added')
      setMemoryOpen(false)
      setMemForm({ layer: 'business', type: 'verified_fact', content: '', source: '' })
      mutateMemory()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Knowledge & policies"
        description="Policies govern every agent. Business memory is injected into agent prompts as verified context — agents may only add labelled observations, never verified facts."
        action={<Btn size="sm" onClick={() => setMemoryOpen(true)}><Plus className="size-4" /> Add business fact</Btn>}
      />
      <Notice tone="neutral">Publishing a policy creates a new version and archives the previous one. Rollback reactivates an earlier version. Every change is audited.</Notice>
      <Tabs tabs={[{ key: 'policies', label: 'Policies' }, { key: 'memory', label: 'Business memory' }]} value={tab} onChange={setTab} />

      {tab === 'policies' ? (
        polErr ? <ErrorBox>{errorMessage(polErr)}</ErrorBox> : polLoading && !polData ? <Loading /> : (
          <div className="space-y-4">
            {grouped.map(([key, versions]) => {
              const active = versions.find((v) => v.status === 'active') ?? versions[0]
              return (
                <Card key={key}>
                  <CardHeader
                    eyebrow={`${key} · v${active.version}`}
                    title={active.title}
                    description={`Effective ${new Date(active.effectiveAt).toLocaleString()} · approved by ${active.approvedBy ?? 'system'}`}
                    action={
                      <>
                        <StatusPill status={active.status} />
                        <Btn size="xs" variant="outline" onClick={() => setPolicyModal({ key, title: active.title, content: active.content })}>New version</Btn>
                      </>
                    }
                  />
                  <div className="px-4 py-4 sm:px-5">
                    <p className="whitespace-pre-wrap text-[13px] leading-6 text-foreground">{active.content}</p>
                    {versions.length > 1 ? (
                      <div className="mt-4 border-t border-border pt-3">
                        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Version history</p>
                        <ul className="space-y-1">
                          {versions.map((v) => (
                            <li key={v._id} className="flex items-center justify-between gap-2 text-[12.5px]">
                              <span>v{v.version} · {new Date(v.effectiveAt).toLocaleDateString()} · <Badge tone={v.status === 'active' ? 'ok' : v.status === 'archived' ? 'neutral' : 'warn'}>{v.status}</Badge></span>
                              {v.status !== 'active' ? (
                                <Btn size="xs" variant="ghost" loading={busy === `rb-${key}-${v.version}`} onClick={() => rollback(key, v.version)}><RotateCcw className="size-3" /> Activate</Btn>
                              ) : <span className="text-[11px] text-muted-foreground">current</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </Card>
              )
            })}
          </div>
        )
      ) : memErr ? <ErrorBox>{errorMessage(memErr)}</ErrorBox> : memLoading && !memData ? <Loading /> : !memData?.records?.length ? (
        <Card><Empty title="No memory records yet">Add verified business facts (e.g. ICP, differentiators, tone) so agents stay consistent.</Empty></Card>
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {memData.records.map((r: any) => (
              <li key={r._id} className="px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="navy">{r.layer}</Badge>
                  <Badge tone={r.type === 'verified_fact' || r.type === 'human_policy' ? 'ok' : r.type === 'hypothesis' ? 'warn' : 'neutral'}>{r.type.replace(/_/g, ' ')}</Badge>
                  <StatusPill status={r.status} />
                  <span className="ml-auto text-[11px] text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-5 text-foreground">{r.content}</p>
                {r.source ? <p className="mt-1 text-[11.5px] text-muted-foreground">Source: {r.source}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Modal open={!!policyModal} onClose={() => setPolicyModal(null)} title={`New version — ${policyModal?.key ?? ''}`} wide>
        <form onSubmit={publishPolicy} className="space-y-4">
          <Field label="Policy title" required><Input value={policyModal?.title ?? ''} onChange={(e) => setPolicyModal((p) => (p ? { ...p, title: e.target.value } : p))} required /></Field>
          <Field label="Policy content" hint="Plain text. Agents receive every active policy in their prompts." required>
            <Textarea value={policyModal?.content ?? ''} onChange={(e) => setPolicyModal((p) => (p ? { ...p, content: e.target.value } : p))} rows={14} required className="font-mono text-[12px] leading-5" />
          </Field>
          <Btn type="submit" loading={busy === 'policy'}>Publish as new version</Btn>
        </form>
      </Modal>

      <Modal open={memoryOpen} onClose={() => setMemoryOpen(false)} title="Add business knowledge">
        <form onSubmit={addMemory} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Layer" required>
              <Select value={memForm.layer} onChange={(e) => setMemForm({ ...memForm, layer: e.target.value })}>
                {MEMORY_LAYERS.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Type" required>
              <Select value={memForm.type} onChange={(e) => setMemForm({ ...memForm, type: e.target.value })}>
                {MEMORY_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Content" required><Textarea value={memForm.content} onChange={(e) => setMemForm({ ...memForm, content: e.target.value })} rows={4} required /></Field>
          <Field label="Source"><Input value={memForm.source} onChange={(e) => setMemForm({ ...memForm, source: e.target.value })} placeholder="Where does this come from?" /></Field>
          <Btn type="submit" loading={busy === 'memory'}>Add to memory</Btn>
        </form>
      </Modal>
    </div>
  )
}
