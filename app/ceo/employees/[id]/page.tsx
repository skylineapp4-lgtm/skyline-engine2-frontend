'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import { KeyRound, LogOut, Pause, Play, UserX } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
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
  cn,
} from '@/components/ui-kit'

export default function EmployeeDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { data, error, isLoading, mutate } = useApi<any>(`/employees/${id}`, {}, 15_000)
  const { data: rolesData } = useApi<{ permissions: any[] }>('/roles')
  const [busy, setBusy] = useState<string | null>(null)
  const [draftPerms, setDraftPerms] = useState<string[] | null>(null)
  const [newPassword, setNewPassword] = useState<string | null>(null)

  const act = async (key: string, call: () => Promise<any>, success: string) => {
    setBusy(key)
    try {
      const result = await call()
      toast.success(success)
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
  const { employee, performance, history, compensationReports } = data
  const perms: string[] = draftPerms ?? employee.permissions
  const editablePerms = (rolesData?.permissions ?? []).filter((p: any) => !p.ceoOnly)

  const toggle = (key: string) => setDraftPerms(perms.includes(key) ? perms.filter((p) => p !== key) : [...perms, key])

  return (
    <div className="space-y-5">
      <PageHeader
        title={employee.name}
        description={<span className="inline-flex flex-wrap items-center gap-2"><StatusPill status={employee.status} /><span>{employee.roleName}</span><span className="font-mono text-[12px]">{employee.email}</span></span>}
        action={
          <>
            {employee.status === 'active' ? (
              <Btn size="sm" variant="outline" onClick={() => act('suspend', () => api(`/employees/${id}/suspend`, { method: 'POST', body: {} }), 'Employee suspended — sessions revoked')} loading={busy === 'suspend'}><Pause className="size-3.5" /> Suspend</Btn>
            ) : (
              <Btn size="sm" variant="outline" onClick={() => act('reactivate', () => api(`/employees/${id}/reactivate`, { method: 'POST', body: {} }), 'Employee reactivated')} loading={busy === 'reactivate'}><Play className="size-3.5" /> Reactivate</Btn>
            )}
            {employee.status !== 'deactivated' ? (
              <Btn size="sm" variant="ghost" onClick={() => act('deactivate', () => api(`/employees/${id}/deactivate`, { method: 'POST', body: {} }), 'Employee deactivated')} loading={busy === 'deactivate'}><UserX className="size-3.5" /> Deactivate</Btn>
            ) : null}
            <Btn size="sm" variant="outline" onClick={() => act('revoke', () => api(`/employees/${id}/revoke-sessions`, { method: 'POST', body: {} }), 'Sessions revoked')} loading={busy === 'revoke'}><LogOut className="size-3.5" /> Revoke sessions</Btn>
            <Btn
              size="sm"
              variant="outline"
              loading={busy === 'reset'}
              onClick={async () => {
                const result = await act('reset', () => api(`/employees/${id}/reset-password`, { method: 'POST', body: {} }), 'Temporary password generated')
                if (result?.temporaryPassword) setNewPassword(result.temporaryPassword)
              }}
            ><KeyRound className="size-3.5" /> Reset password</Btn>
          </>
        }
      />
      <p className="-mt-2 text-[12.5px]"><Link href="/ceo/employees" className="text-muted-foreground hover:text-foreground">← All employees</Link></p>

      {newPassword ? (
        <Notice tone="warn">
          New temporary password for {employee.email} (shown once): <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[12px]">{newPassword}</code>. All existing sessions were revoked.
        </Notice>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Cases resolved" value={performance.resolved} hint={`${performance.reopened} reopened`} tone="ok" />
        <Stat label="Open assignments" value={performance.assigned - performance.closed} hint={`${performance.assigned} total assigned`} tone="brand" />
        <Stat label="Avg resolution" value={performance.avgResolutionHours != null ? `${performance.avgResolutionHours.toFixed(1)}h` : '—'} tone="neutral" />
        <Stat label="Case notes" value={performance.notes} tone="neutral" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Access" title="Account & permissions" />
            <div className="px-4 py-4 sm:px-5">
              <dl>
                <KeyVal label="Employee code">{employee.employeeCode}</KeyVal>
                <KeyVal label="2FA">{employee.totpEnabled ? <Badge tone="ok">enrolled {employee.totpEnrolledAt ? new Date(employee.totpEnrolledAt).toLocaleDateString() : ''}</Badge> : <Badge tone="warn">not enrolled</Badge>}</KeyVal>
                <KeyVal label="Last login">{employee.lastLoginAt ? new Date(employee.lastLoginAt).toLocaleString() : 'never'}</KeyVal>
                <KeyVal label="Created">{new Date(employee.createdAt).toLocaleString()}</KeyVal>
              </dl>
            </div>
          </Card>

          <Card>
            <CardHeader
              eyebrow="Fine tune"
              title="Permissions"
              description="Role defaults apply first; adjust individual permissions here when needed."
              action={draftPerms ? <Btn size="xs" loading={busy === 'perms'} onClick={async () => {
                if (await act('perms', () => api(`/employees/${id}`, { method: 'PATCH', body: { permissions: perms } }), 'Permissions updated')) setDraftPerms(null)
              }}>Save permissions</Btn> : undefined}
            />
            <div className="max-h-[340px] space-y-1 overflow-y-auto px-4 py-4 thin-scroll sm:px-5">
              {editablePerms.map((p: any) => (
                <label key={p.key} className="flex items-start gap-2 rounded px-1 py-0.5 text-[12.5px] hover:bg-muted/50">
                  <input type="checkbox" checked={perms.includes(p.key)} onChange={() => toggle(p.key)} className="mt-0.5" />
                  <span>{p.label} <span className="font-mono text-[10px] text-muted-foreground">{p.key}</span></span>
                </label>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader eyebrow="Evidence of work" title="Activity history" />
            {!history.length ? <Empty title="No recorded activity yet" /> : (
              <ul className="max-h-[320px] divide-y divide-border overflow-y-auto thin-scroll">
                {history.map((h: any) => (
                  <li key={h._id} className="px-4 py-2 sm:px-5">
                    <p className="text-[12.5px] text-foreground"><span className="font-mono text-[11px] text-brand">{h.type.replace(/_/g, ' ')}</span> {h.summary}</p>
                    <p className="text-[11px] text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader eyebrow="Pay" title="Compensation reports" action={<Link href="/ceo/compensation" className="text-[12.5px] font-medium text-brand hover:underline">Compensation</Link>} />
            {!compensationReports.length ? <Empty title="No compensation reports yet">Generate a report for a period from the Compensation page.</Empty> : (
              <ul className="divide-y divide-border">
                {compensationReports.map((r: any) => (
                  <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
                    <div>
                      <p className="text-[13px] text-foreground">{new Date(r.periodStart).toLocaleDateString()} – {new Date(r.periodEnd).toLocaleDateString()}</p>
                      <p className="text-[11.5px] text-muted-foreground">{r.lines?.length ?? 0} case(s) · {r.currency}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] font-medium">{formatMoney(r.totalMinor, r.currency)}</span>
                      <StatusPill status={r.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
