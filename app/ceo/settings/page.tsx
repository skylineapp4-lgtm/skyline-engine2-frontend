'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, Circle, KeyRound, ShieldCheck, XCircle } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import {
  Badge,
  Btn,
  Card,
  CardHeader,
  ErrorBox,
  Field,
  Input,
  Loading,
  Notice,
  PageHeader,
  StatusPill,
  Textarea,
  cn,
} from '@/components/ui-kit'

const TOGGLES: { key: string; label: string; hint: string }[] = [
  { key: 'outreachEnabled', label: 'Outreach enabled', hint: 'Allows the Conversation Agent to email qualified prospects and follow up. Off by default.' },
  { key: 'prospectingScheduleEnabled', label: 'Scheduled prospecting', hint: 'Lets the worker run prospecting every 6 hours against the target market.' },
  { key: 'postDeliveryFollowUpEnabled', label: 'Post-delivery follow-up', hint: 'Sends one thank-you/feedback email 48h after a report is delivered.' },
  { key: 'supportEscalationEnabled', label: 'Support escalation policy', hint: 'Alerts the CEO when cases stall and transfers them after the harder threshold.' },
  { key: 'engineContractsAcknowledged', label: 'Engine 3 & 4 contracts verified', hint: 'Confirm you checked request/response mapping against the providers\u2019 documentation. Required for live activation.' },
  { key: 'aiOperationsPaused', label: 'Pause all AI operations', hint: 'Emergency brake: agents refuse new runs immediately.' },
]

const NUMBERS: { key: string; label: string; hint: string }[] = [
  { key: 'supportCaseAlertHours', label: 'Case progress alert (hours)', hint: 'No recorded progress for this long → CEO alert (when escalation policy is on).' },
  { key: 'supportCaseTransferHours', label: 'Case transfer threshold (hours)', hint: 'Unresolved this long → transferred to the CEO.' },
  { key: 'maxFollowUps', label: 'Max follow-ups per conversation', hint: 'Hard limit. Replies, opt-outs and purchases also stop follow-ups.' },
  { key: 'followUpIntervalHours', label: 'Follow-up interval (hours)', hint: 'Minimum gap between outbound emails in a thread.' },
  { key: 'outreachDailyLimit', label: 'Daily outreach limit', hint: 'Maximum first-touch emails per UTC day.' },
  { key: 'prospectDailyTarget', label: 'Daily prospect target', hint: 'Below target triggers an honest notification — quality rules are never relaxed.' },
  { key: 'supportCaseCapacityPerEmployee', label: 'Support cases per employee', hint: 'Assignment skips employees at or above this open-case load.' },
  { key: 'employeeSessionTtlMinutes', label: 'Employee session (minutes)', hint: 'Absolute lifetime of an employee session.' },
  { key: 'ceoSessionTtlMinutes', label: 'CEO session (minutes)', hint: 'Absolute lifetime of a CEO session.' },
  { key: 'backupIntervalHours', label: 'Backup interval (hours)', hint: 'Scheduled encrypted backup cadence.' },
]

export default function SettingsPage() {
  const { data, error, isLoading, mutate } = useApi<any>('/settings', {}, 30_000)
  const { data: readiness, mutate: mutateReadiness } = useApi<{ ready: boolean; checks: any[] }>('/system/live-readiness', {}, 20_000)
  const [draft, setDraft] = useState<Record<string, any>>({})
  const [targetDraft, setTargetDraft] = useState({ industries: '', geographies: '', profile: '' })
  const [saving, setSaving] = useState(false)
  const [activating, setActivating] = useState(false)
  const [attest, setAttest] = useState({ confirm: false, testsPassed: false, e2ePassed: false })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  const [pwBusy, setPwBusy] = useState(false)

  useEffect(() => {
    if (data?.settings) {
      const s = data.settings
      setDraft({})
      setTargetDraft({
        industries: (s.targetMarket?.industries ?? []).join(', '),
        geographies: (s.targetMarket?.geographies ?? []).join(', '),
        profile: s.targetMarket?.profile ?? '',
      })
    }
  }, [data?.settings && JSON.stringify(data.settings.targetMarket)])

  const s = data?.settings
  const valueOf = (key: string) => (key in draft ? draft[key] : s?.[key])

  const changed = useMemo(() => {
    if (!s) return {}
    const updates: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(draft)) {
      if (k === 'targetMarket') continue
      if (String(v) !== String(s[k])) updates[k] = v
    }
    const split = (x: string) => x.split(',').map((t) => t.trim()).filter(Boolean)
    const tm = { industries: split(targetDraft.industries), geographies: split(targetDraft.geographies), profile: targetDraft.profile }
    const original = s.targetMarket ?? { industries: [], geographies: [], profile: '' }
    if (JSON.stringify(tm) !== JSON.stringify({ industries: original.industries ?? [], geographies: original.geographies ?? [], profile: original.profile ?? '' })) {
      updates.targetMarket = tm
    }
    return updates
  }, [draft, targetDraft, s])

  const save = async () => {
    const keys = Object.keys(changed)
    if (!keys.length) {
      toast.info('No changes to save')
      return
    }
    setSaving(true)
    try {
      await api('/settings', { method: 'PATCH', body: { updates: changed } })
      toast.success(`Saved ${keys.length} setting(s)`)
      await mutate()
      await mutateReadiness()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const activate = async (e: React.FormEvent) => {
    e.preventDefault()
    setActivating(true)
    try {
      await api('/system/live-activation', { method: 'POST', body: attest })
      toast.success('Live activation recorded')
      await mutate()
      await mutateReadiness()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setActivating(false)
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwBusy(true)
    try {
      await api('/auth/password', { method: 'POST', body: pw })
      toast.success('Password changed — other sessions were revoked')
      setPw({ currentPassword: '', newPassword: '' })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setPwBusy(false)
    }
  }

  if (isLoading && !data) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  if (!s) return null

  const checks = readiness?.checks ?? []
  const passed = checks.filter((c) => c.passed).length
  const liveReady = readiness?.ready ?? false
  const activated = s.liveActivation?.approvedAt ? new Date(s.liveActivation.approvedAt) : null
  const envGroups = (data.env ?? []).reduce((acc: Record<string, any[]>, e: any) => {
    acc[e.group] = acc[e.group] ?? []
    acc[e.group].push(e)
    return acc
  }, {})
  const missingLive = (data.env ?? []).filter((e: any) => e.liveMissing).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Operational controls for autonomous behaviour, notification thresholds and the live-mode activation gate."
        action={<Btn onClick={save} loading={saving} disabled={!Object.keys(changed).length}>Save {Object.keys(changed).length ? `${Object.keys(changed).length} change(s)` : 'settings'}</Btn>}
      />

      {data.mode === 'test' ? (
        <Notice tone="warn"><strong>TEST MODE.</strong> SKYLINE_MODE=test: Paystack test keys only, outbound mail restricted to EMAIL_TEST_ALLOWLIST, order preparation and delivery paused. Set SKYLINE_MODE=live and complete activation below to go live.</Notice>
      ) : (
        <Notice tone="ok"><strong>LIVE MODE.</strong> Live guard: {liveReady && activated ? 'active — payments and outbound mail permitted' : 'blocked until every readiness check passes and activation is recorded'}.</Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Autonomy" title="Operational switches" />
            <div className="divide-y divide-border">
              {TOGGLES.map((t) => {
                const checked = !!valueOf(t.key)
                return (
                  <label key={t.key} className="flex cursor-pointer items-start justify-between gap-4 px-4 py-3 sm:px-5">
                    <span>
                      <span className="block text-[13.5px] font-medium text-foreground">{t.label}</span>
                      <span className="mt-0.5 block text-[12px] leading-5 text-muted-foreground">{t.hint}</span>
                    </span>
                    <input type="checkbox" className="mt-1 size-4 shrink-0 accent-[var(--brand)]" checked={checked} onChange={(e) => setDraft({ ...draft, [t.key]: e.target.checked })} />
                  </label>
                )
              })}
            </div>
          </Card>

          <Card>
            <CardHeader eyebrow="Thresholds" title="Limits & timers" />
            <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
              {NUMBERS.map((n) => (
                <Field key={n.key} label={n.label} hint={n.hint}>
                  <Input type="number" min={0} value={valueOf(n.key) ?? ''} onChange={(e) => setDraft({ ...draft, [n.key]: Number(e.target.value) })} className="font-mono" />
                </Field>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader eyebrow="Prospecting" title="Default target market" />
            <div className="grid gap-4 px-4 py-4 sm:px-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Industries" hint="Comma separated"><Input value={targetDraft.industries} onChange={(e) => setTargetDraft({ ...targetDraft, industries: e.target.value })} placeholder="Robotics, Manufacturing" /></Field>
                <Field label="Geographies" hint="Comma separated"><Input value={targetDraft.geographies} onChange={(e) => setTargetDraft({ ...targetDraft, geographies: e.target.value })} placeholder="United Kingdom" /></Field>
              </div>
              <Field label="Target profile"><Textarea value={targetDraft.profile} onChange={(e) => setTargetDraft({ ...targetDraft, profile: e.target.value })} rows={2} /></Field>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              eyebrow="Go live"
              title="Live activation"
              description={`${passed}/${checks.length} readiness checks passing.`}
              action={<StatusPill status={liveReady ? 'ready' : 'not_configured'} />}
            />
            <div className="space-y-4 px-4 py-4 sm:px-5">
              {activated ? (
                <Notice tone="ok"><ShieldCheck className="mr-1 inline size-4" /> Activation recorded {activated.toLocaleString()} by {s.liveActivation.approvedBy}. Automated tests and end-to-end flow were attested.</Notice>
              ) : null}
              <ul className="space-y-1.5">
                {checks.map((c: any) => (
                  <li key={c.id} className="flex items-start gap-2 text-[12.5px] leading-5">
                    {c.passed ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" />}
                    <span className={cn('min-w-0', c.passed ? 'text-foreground' : 'text-foreground')}>
                      {c.label}
                      {!c.passed ? <span className="block text-[11.5px] text-danger/90">{c.detail}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
              <form onSubmit={activate} className="space-y-2.5 rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-[12.5px] font-medium text-foreground">Attestations (required, recorded with your name)</p>
                {([
                  ['confirm', 'I confirm I want to enable live mode for this deployment'],
                  ['testsPassed', 'The automated test suite (unit + integration) has passed against this codebase'],
                  ['e2ePassed', 'The end-to-end flow has been verified: prospect → deal → payment → report → delivery'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-start gap-2 text-[12.5px] leading-5">
                    <input type="checkbox" className="mt-0.5" checked={(attest as any)[key]} onChange={(e) => setAttest({ ...attest, [key]: e.target.checked })} />
                    <span>{label}</span>
                  </label>
                ))}
                <Btn type="submit" loading={activating} disabled={!liveReady || !attest.confirm || !attest.testsPassed || !attest.e2ePassed} className="w-full">
                  Record live activation
                </Btn>
                {!liveReady ? <p className="text-[11.5px] text-muted-foreground">Blocked until every readiness check passes. A mode switch alone can never bypass these checks.</p> : null}
              </form>
            </div>
          </Card>

          <Card>
            <CardHeader eyebrow="Account" title="Change password" description="Changing your password signs out your other sessions." />
            <form onSubmit={changePassword} className="space-y-3 px-4 py-4 sm:px-5">
              <Field label="Current password" required><Input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></Field>
              <Field label="New password" hint="At least 12 characters with three character classes." required><Input type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /></Field>
              <Btn type="submit" variant="outline" loading={pwBusy}><KeyRound className="size-4" /> Change password</Btn>
            </form>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          eyebrow="Environment"
          title={`Required variables (${missingLive} live requirement(s) missing)`}
          description="Presence only — secret values are never shown here. Live-required variables are marked."
        />
        <div className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-2">
          {Object.entries(envGroups).map(([group, vars]: any) => (
            <div key={group}>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{group}</p>
              <ul className="space-y-1">
                {vars.map((v: any) => (
                  <li key={v.key} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-mono text-[11.5px] text-foreground">{v.key}{v.secret ? <span className="text-muted-foreground"> (secret)</span> : null}</span>
                    {v.present ? <Badge tone="ok">set</Badge> : v.liveRequired ? <Badge tone="danger">missing · live</Badge> : <Badge tone="neutral">not set</Badge>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
