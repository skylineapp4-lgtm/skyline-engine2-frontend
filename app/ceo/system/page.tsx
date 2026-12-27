'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { DatabaseBackup, HardDriveDownload, MailCheck, PlayCircle, RefreshCw, RotateCcw } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import {
  Badge,
  Btn,
  Card,
  CardHeader,
  Empty,
  ErrorBox,
  KeyVal,
  Loading,
  Notice,
  PageHeader,
  Stat,
  StatusPill,
  Table,
  Td,
  Th,
  cn,
} from '@/components/ui-kit'

export default function SystemPage() {
  const { data, error, isLoading, mutate } = useApi<any>('/system/health', {}, 15_000)
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (key: string, path: string, success: string | ((result: any) => string), body: any = {}) => {
    setBusy(key)
    try {
      const result = await api(path, { method: 'POST', body })
      toast.success(typeof success === 'function' ? success(result) : success)
      mutate()
      return result
    } catch (err) {
      toast.error(errorMessage(err))
      return null
    } finally {
      setBusy(null)
    }
  }

  if (isLoading && !data) return <Loading />
  if (error) return <ErrorBox>{errorMessage(error)}</ErrorBox>
  if (!data) return null

  const checks = data.liveReadiness?.checks ?? []
  const passed = checks.filter((c: any) => c.passed).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="System health & backups"
        description="Connectivity of every integration, worker heartbeat, queue state, failed jobs, webhook issues, encrypted backups and restore verification."
        action={
          <>
            <Btn size="sm" onClick={() => run('checks', '/system/health/checks', (r) => `Checks done: ${r.results.filter((x: any) => x.status === 'verified').length}/${r.results.length} verified`)} loading={busy === 'checks'}><RefreshCw className="size-3.5" /> Run integration checks</Btn>
            <Btn size="sm" variant="outline" onClick={() => run('backup', '/backups/run', (r) => `Backup ${r.backup.status}`)} loading={busy === 'backup'}><DatabaseBackup className="size-3.5" /> Backup now</Btn>
            <Btn size="sm" variant="outline" onClick={() => run('restore', '/backups/restore-test', (r) => `Restore test ${r.backup.status}${r.backup.error ? `: ${r.backup.error}` : ''}`)} loading={busy === 'restore'}><HardDriveDownload className="size-3.5" /> Restore test</Btn>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Database" value={data.database.ok ? 'Online' : 'Down'} hint={data.database.message} tone={data.database.ok ? 'ok' : 'danger'} />
        <Stat label="Worker" value={data.worker.healthy ? 'Active' : 'Offline'} hint={data.worker.lastHeartbeat ? `Last heartbeat ${new Date(data.worker.lastHeartbeat).toLocaleTimeString()}` : 'No heartbeat recorded — start the worker process'} tone={data.worker.healthy ? 'ok' : 'warn'} />
        <Stat label="Queue" value={`${data.queue.queued} queued`} hint={`${data.queue.running} running · ${data.queue.failed} retrying · ${data.queue.dead} dead`} tone={data.queue.dead ? 'danger' : 'neutral'} />
        <Stat label="Live readiness" value={`${passed}/${checks.length}`} hint={data.liveReadiness.ready ? 'Ready to activate in Settings' : `${data.missingLiveEnv.length} env var(s) missing`} tone={data.liveReadiness.ready ? 'ok' : 'warn'} />
      </div>

      {!data.worker.healthy ? (
        <Notice tone="warn">
          The worker process is not sending heartbeats. Background jobs (emails, research polling, deliveries, backups) will not run until it does. Run <span className="font-mono">pnpm worker</span> or deploy <span className="font-mono">server/worker.ts</span> on a worker host.
        </Notice>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader eyebrow="Integrations" title="Connectivity & verification" description="Run checks to refresh. Contract acknowledgment for Engines 3 & 4 lives in Settings." />
          <Table>
            <thead><tr><Th>Integration</Th><Th>Status</Th><Th>Result</Th><Th>Checked</Th></tr></thead>
            <tbody>
              {data.integrations.map((i: any) => (
                <tr key={i.name} className="align-top">
                  <Td className="text-[13px] font-medium">{i.label || i.name}</Td>
                  <Td><StatusPill status={i.status} /></Td>
                  <Td className="max-w-[300px] text-[12px] leading-4 text-muted-foreground">{i.lastResult?.message ?? '—'}</Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-muted-foreground">{i.lastCheckedAt ? new Date(i.lastCheckedAt).toLocaleString() : 'never'}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Live readiness" title={`${passed}/${checks.length} checks passing`} action={<Link href="/ceo/settings" className="text-[12.5px] font-medium text-brand hover:underline">Open activation</Link>} />
            <ul className="max-h-[260px] space-y-1.5 overflow-y-auto px-4 py-4 text-[12.5px] thin-scroll sm:px-5">
              {checks.map((c: any) => (
                <li key={c.id} className="flex items-start gap-2">
                  <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', c.passed ? 'bg-ok' : 'bg-danger')} />
                  <span className={c.passed ? 'text-foreground' : 'text-muted-foreground'}>{c.label}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader eyebrow="Quick jobs" title="Run a worker job now" description="Useful when verifying integrations without waiting for the schedule." />
            <div className="flex flex-wrap gap-2 px-4 py-4 sm:px-5">
              <Btn size="xs" variant="outline" onClick={() => run('j-rec', '/jobs/run-now', 'Payment reconciliation queued', { type: 'payment.reconcile' })} loading={busy === 'j-rec'}><PlayCircle className="size-3.5" /> Reconcile payments</Btn>
              <Btn size="xs" variant="outline" onClick={() => run('j-fol', '/jobs/run-now', 'Follow-up sweep queued', { type: 'followup.sweep' })} loading={busy === 'j-fol'}><PlayCircle className="size-3.5" /> Follow-up sweep</Btn>
              <Btn size="xs" variant="outline" onClick={() => run('j-mon', '/jobs/run-now', 'Support monitor queued', { type: 'support.monitor' })} loading={busy === 'j-mon'}><PlayCircle className="size-3.5" /> Support monitor</Btn>
              <Btn size="xs" variant="outline" onClick={() => run('j-inbox', '/jobs/run-now', 'Inbox poll queued', { type: 'inbox.poll' })} loading={busy === 'j-inbox'}><MailCheck className="size-3.5" /> Poll inbox</Btn>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader eyebrow="Resilience" title="Backups & restore tests" description="Encrypted AES-256-GCM artifacts. Restore tests load the latest backup into MONGODB_RESTORE_TEST_URI and verify counts." />
          {!data.backups.length ? <Empty title="No backups yet">Configure BACKUP_STORAGE_PROVIDER, BACKUP_ENCRYPTION_KEY and run a backup.</Empty> : (
            <Table>
              <thead><tr><Th>Type</Th><Th>Status</Th><Th>Size</Th><Th>Finished</Th><Th /></tr></thead>
              <tbody>
                {data.backups.map((b: any) => (
                  <tr key={b._id} className="align-top">
                    <Td className="text-[12.5px]">{b.type === 'restore_test' ? 'Restore test' : 'Backup'}<p className="font-mono text-[10.5px] text-muted-foreground">{b.storageProvider ?? '—'} · {b.collections?.length ?? 0} collections</p></Td>
                    <Td><StatusPill status={b.status} />{b.error ? <p className="mt-1 max-w-[200px] text-[11px] text-danger">{b.error}</p> : null}</Td>
                    <Td className="font-mono text-[11.5px]">{b.sizeBytes ? `${(b.sizeBytes / 1024).toFixed(1)} KB` : '—'}</Td>
                    <Td className="whitespace-nowrap text-[11.5px] text-muted-foreground">{b.finishedAt ? new Date(b.finishedAt).toLocaleString() : '—'}</Td>
                    <Td>{b.type === 'backup' && b.status === 'succeeded' ? <span className="font-mono text-[10px] text-muted-foreground" title={b.checksum}>{b.checksum?.slice(0, 10)}…</span> : null}{b.verification?.counts ? <span className="font-mono text-[10px] text-ok">verified</span> : null}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          <div className="px-4 py-3 text-[11.5px] leading-4 text-muted-foreground sm:px-5">
            A restore test refuses to overwrite the production database. Atlas users may lack dropDatabase — Skyline clears collections instead.
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Failures" title="Dead jobs" description="Jobs that exhausted retries. Fix the cause, then retry." />
            {!data.deadJobs.length ? <Empty title="No dead jobs" /> : (
              <ul className="divide-y divide-border">
                {data.deadJobs.map((j: any) => (
                  <li key={j.id} className="px-4 py-2.5 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[12px] text-foreground">{j.type}</span>
                      <Btn size="xs" variant="outline" loading={busy === `retry-${j.id}`} onClick={() => run(`retry-${j.id}`, `/jobs/${j.id}/retry`, `Re-queued ${j.type}`)}><RotateCcw className="size-3" /> Retry</Btn>
                    </div>
                    <p className="mt-0.5 text-[12px] text-danger">{j.lastError}</p>
                    <p className="text-[11px] text-muted-foreground">{j.attempts} attempt(s) · {j.finishedAt ? new Date(j.finishedAt).toLocaleString() : '—'}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader eyebrow="Payments" title="Webhook issues" description="Invalid signatures or processing errors recorded for Paystack webhooks." />
            {!data.webhookIssues.length ? <Empty title="No webhook issues" /> : (
              <ul className="divide-y divide-border">
                {data.webhookIssues.map((w: any) => (
                  <li key={w._id} className="px-4 py-2 text-[12px] sm:px-5">
                    <div className="flex items-center gap-2"><Badge tone={w.signatureValid ? 'warn' : 'danger'}>{w.signatureValid ? 'processing error' : 'invalid signature'}</Badge><span className="font-mono">{w.eventType || 'unknown'}</span><span className="text-muted-foreground">{w.reference ?? ''}</span></div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{new Date(w.receivedAt).toLocaleString()}{w.status === 'error' ? ' · retrying via queue' : ' · ignored'}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader eyebrow="Runtime" title="Environment gaps" />
            <div className="px-4 py-4 sm:px-5">
              <dl>
                <KeyVal label="Mode">{data.mode}</KeyVal>
                <KeyVal label="AI operations">{data.aiOperationsPaused ? <Badge tone="danger">paused</Badge> : <Badge tone="ok">running</Badge>}</KeyVal>
                <KeyVal label="Missing live vars">{data.missingLiveEnv.length ? <span className="break-words font-mono text-[11.5px] text-danger">{data.missingLiveEnv.join(', ')}</span> : <Badge tone="ok">none</Badge>}</KeyVal>
                <KeyVal label="Worker process">{data.worker.info ? <span className="font-mono text-[11.5px]">{data.worker.info.workerId} · pid {data.worker.info.pid}</span> : '—'}</KeyVal>
              </dl>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
