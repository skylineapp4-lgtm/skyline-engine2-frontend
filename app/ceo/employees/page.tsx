'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Copy, Plus, ShieldCheck } from 'lucide-react'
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
  Table,
  Tabs,
  Td,
  Th,
} from '@/components/ui-kit'

export default function EmployeesPage() {
  const [tab, setTab] = useState('employees')
  const { data: empData, error: empError, isLoading: empLoading, mutate: mutateEmps } = useApi<{ employees: any[] }>('/employees', {}, 20_000)
  const { data: rolesData, mutate: mutateRoles } = useApi<{ roles: any[]; permissions: any[]; roleDefaults: any }>('/roles')
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'support_specialist' })
  const [busy, setBusy] = useState<string | null>(null)
  const [tempPassword, setTempPassword] = useState<{ email: string; password: string } | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string[]>>({})

  const employeeRoles = useMemo(() => (rolesData?.roles ?? []).filter((r) => r.key !== 'ceo'), [rolesData])
  const ceoOnly = useMemo(() => new Set((rolesData?.permissions ?? []).filter((p: any) => p.ceoOnly).map((p: any) => p.key)), [rolesData])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('create')
    try {
      const result = await api('/employees', { method: 'POST', body: form })
      setCreateOpen(false)
      setTempPassword({ email: result.employee.email, password: result.temporaryPassword })
      setForm({ name: '', email: '', role: 'support_specialist' })
      mutateEmps()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const permissionsFor = (role: any) => drafts[role.key] ?? role.permissions

  const togglePerm = (role: any, key: string) => {
    const current = permissionsFor(role)
    const next = current.includes(key) ? current.filter((k: string) => k !== key) : [...current, key]
    setDrafts((prev) => ({ ...prev, [role.key]: next }))
  }

  const saveRole = async (role: any) => {
    setBusy(`role-${role.key}`)
    try {
      const result = await api(`/roles/${role.key}`, { method: 'PATCH', body: { permissions: permissionsFor(role) } })
      toast.success(`Permissions saved · applied to ${result.updatedUsers} employee(s)`)
      setDrafts((prev) => { const next = { ...prev }; delete next[role.key]; return next })
      mutateRoles()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const copyTemp = async () => {
    if (!tempPassword) return
    try {
      await navigator.clipboard.writeText(tempPassword.password)
      toast.success('Temporary password copied')
    } catch {
      toast.error('Copy failed')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employees & roles"
        description="Create employee accounts, assign roles and permissions, and manage access. Employees can never receive CEO-only permissions."
        action={<Btn size="sm" onClick={() => setCreateOpen(true)}><Plus className="size-4" /> New employee</Btn>}
      />

      {tempPassword ? (
        <Notice tone="warn">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Temporary password for <strong>{tempPassword.email}</strong> (shown once): <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[12px]">{tempPassword.password}</code>.
              The employee must enrol 2FA on first sign-in and change it from account settings.
            </span>
            <span className="flex gap-2">
              <Btn size="xs" variant="outline" onClick={copyTemp}><Copy className="size-3" /> Copy</Btn>
              <Btn size="xs" variant="ghost" onClick={() => setTempPassword(null)}>Dismiss</Btn>
            </span>
          </div>
        </Notice>
      ) : null}

      <Tabs tabs={[{ key: 'employees', label: 'Employees' }, { key: 'roles', label: 'Roles & permissions' }]} value={tab} onChange={setTab} />

      {tab === 'employees' ? (
        <Card>
          {empError ? <ErrorBox>{errorMessage(empError)}</ErrorBox> : null}
          {empLoading && !empData ? <Loading /> : !empData?.employees?.length ? (
            <Empty title="No employees yet">Create a support specialist or delivery coordinator so cases can be assigned.</Empty>
          ) : (
            <Table>
              <thead><tr><Th>Employee</Th><Th>Role</Th><Th>Status</Th><Th>2FA</Th><Th>Last login</Th></tr></thead>
              <tbody>
                {empData.employees.map((e) => (
                  <tr key={e.id} className="hover:bg-muted/30">
                    <Td>
                      <Link href={`/ceo/employees/${e.id}`} className="text-[13.5px] font-medium text-brand hover:underline">{e.name}</Link>
                      <p className="font-mono text-[11.5px] text-muted-foreground">{e.email} · {e.employeeCode}</p>
                    </Td>
                    <Td className="text-[12.5px]">{e.roleName}</Td>
                    <Td><StatusPill status={e.status} /></Td>
                    <Td>{e.totpEnabled ? <Badge tone="ok">enrolled</Badge> : <Badge tone="warn">pending</Badge>}</Td>
                    <Td className="text-[12px] text-muted-foreground">{e.lastLoginAt ? new Date(e.lastLoginAt).toLocaleString() : 'never'}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          <Notice tone="neutral">
            <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4" /> System roles can be adjusted, but CEO-only permissions (settings, employees, pricing approvals, audit, backups) can never be delegated.</span>
          </Notice>
          {(rolesData?.roles ?? []).map((role) => {
            const current = permissionsFor(role)
            const dirty = !!drafts[role.key]
            const groups = (rolesData?.permissions ?? []).reduce((acc: Record<string, any[]>, p: any) => {
              acc[p.group] = acc[p.group] ?? []
              acc[p.group].push(p)
              return acc
            }, {})
            return (
              <Card key={role.key}>
                <CardHeader eyebrow={role.key} title={role.name} description={role.description} action={role.ceo ? <Badge tone="navy">full access</Badge> : dirty ? <Btn size="xs" loading={busy === `role-${role.key}`} onClick={() => saveRole(role)}>Save changes</Btn> : <Badge tone="neutral">unchanged</Badge>} />
                {role.ceo ? (
                  <div className="px-4 py-4 text-[13px] text-muted-foreground sm:px-5">The CEO role always has every permission and cannot be edited.</div>
                ) : (
                  <div className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-2">
                    {Object.entries(groups).map(([group, perms]) => (
                      <div key={group}>
                        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{group}</p>
                        <div className="space-y-1">
                          {perms.map((perm: any) => {
                            const locked = ceoOnly.has(perm.key)
                            return (
                              <label key={perm.key} className={`flex items-start gap-2 text-[12.5px] ${locked ? 'opacity-50' : ''}`}>
                                <input type="checkbox" disabled={locked} checked={current.includes(perm.key)} onChange={() => togglePerm(role, perm.key)} className="mt-0.5" />
                                <span><span className="text-foreground">{perm.label}</span> {locked ? <span className="text-[10.5px] text-muted-foreground">(CEO only)</span> : null}<span className="block font-mono text-[10px] text-muted-foreground">{perm.key}</span></span>
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New employee">
        <form onSubmit={create} className="space-y-4">
          <Field label="Full name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Work email" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Role" hint="Support specialists and delivery coordinators are eligible for case assignment." required>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {employeeRoles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
            </Select>
          </Field>
          <Notice tone="neutral">A strong temporary password is generated and shown once. Two-factor enrolment is required at first login.</Notice>
          <Btn type="submit" loading={busy === 'create'}>Create employee</Btn>
        </form>
      </Modal>
    </div>
  )
}
