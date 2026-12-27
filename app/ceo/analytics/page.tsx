'use client'

import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import { Card, CardHeader, Empty, ErrorBox, Loading, PageHeader, Stat, Table, Tabs, Td, Th } from '@/components/ui-kit'

export default function AnalyticsPage() {
  const [days, setDays] = useState(30)
  const { data, error, isLoading } = useApi<any>(`/analytics?days=${days}`, {}, 30_000)

  const funnel = data?.funnel
  const funnelSteps = funnel ? [
    { label: 'Prospects discovered', value: funnel.prospectsDiscovered },
    { label: 'Prospects qualified', value: funnel.prospectsQualified },
    { label: 'Outreach sent', value: funnel.outreachSent },
    { label: 'Replies received', value: funnel.repliesReceived },
    { label: 'Deals created', value: funnel.dealsCreated },
    { label: 'Deals agreed', value: funnel.dealsAgreed },
    { label: 'Orders created', value: funnel.ordersCreated },
    { label: 'Payments verified', value: funnel.paymentsVerified },
    { label: 'Orders delivered', value: funnel.ordersDelivered },
  ] : []
  const maxFunnel = Math.max(1, ...funnelSteps.map((s) => s.value))
  const chartData = (data?.revenue?.series ?? []).map((r: any) => ({ date: r.date.slice(5), amount: r.totalMinor / 100 }))

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics"
        description="Business and agent performance from recorded events — funnel, verified revenue, delivery quality and support throughput."
        action={<Tabs tabs={[{ key: '7', label: '7 days' }, { key: '30', label: '30 days' }, { key: '90', label: '90 days' }]} value={String(days)} onChange={(k) => setDays(Number(k))} />}
      />
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      {isLoading && !data ? <Loading /> : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Verified revenue" value={formatMoney(data.revenue.totalMinor, data.revenue.currency)} hint={`${data.funnel.paymentsVerified} payment(s) in ${days} days`} tone="ok" />
            <Stat label="Deals agreed" value={data.funnel.dealsAgreed} hint={`${data.funnel.dealsCreated} deals created`} tone="brand" />
            <Stat label="Avg paid → delivered" value={data.delivery.avgCycleHours != null ? `${data.delivery.avgCycleHours.toFixed(1)}h` : '—'} hint={data.delivery.onTimePercent != null ? `${data.delivery.onTimePercent}% on time` : 'no deliveries yet'} tone="navy" />
            <Stat label="Missed targets" value={data.delivery.missedTargets} hint={`${data.support.open} open case(s)`} tone={data.delivery.missedTargets ? 'danger' : 'neutral'} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <Card>
              <CardHeader eyebrow="Revenue" title={`Verified payments by day (${data.revenue.currency})`} description="Only Payments records confirmed with Paystack are counted." />
              {chartData.length ? (
                <div className="h-[240px] px-2 py-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                      <defs>
                        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1d4ed8" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#d8e0ea" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#52627a' }} stroke="#d8e0ea" />
                      <YAxis tick={{ fontSize: 11, fill: '#52627a' }} stroke="#d8e0ea" width={48} />
                      <Tooltip formatter={(v: any) => [`${data.revenue.currency} ${Number(v).toFixed(2)}`, 'Verified']} labelStyle={{ fontSize: 12 }} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #d8e0ea' }} />
                      <Area type="monotone" dataKey="amount" stroke="#1d4ed8" strokeWidth={2} fill="url(#rev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : <Empty title="No verified payments in this period" />}
            </Card>

            <Card>
              <CardHeader eyebrow="Pipeline" title="Funnel" />
              <div className="space-y-2.5 px-4 py-4 sm:px-5">
                {funnelSteps.map((s) => (
                  <div key={s.label}>
                    <div className="mb-0.5 flex justify-between text-[12px]"><span className="text-foreground">{s.label}</span><span className="font-mono text-muted-foreground">{s.value}</span></div>
                    <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-brand" style={{ width: `${(s.value / maxFunnel) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader eyebrow="AI workforce" title="Agent performance" />
              {!data.agents.length ? <Empty title="No agent runs in this period" /> : (
                <Table>
                  <thead><tr><Th>Agent</Th><Th className="text-right">Runs</Th><Th className="text-right">OK</Th><Th className="text-right">Failed</Th><Th className="text-right">Avg</Th></tr></thead>
                  <tbody>
                    {data.agents.map((a: any) => (
                      <tr key={a.agentKey}>
                        <Td className="font-mono text-[12px]">{a.agentKey}</Td>
                        <Td className="text-right font-mono">{a.runs}</Td>
                        <Td className="text-right font-mono text-ok">{a.succeeded}</Td>
                        <Td className="text-right font-mono text-danger">{a.failed}</Td>
                        <Td className="text-right font-mono text-muted-foreground">{a.avgDurationMs ? `${(a.avgDurationMs / 1000).toFixed(1)}s` : '—'}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
            <Card>
              <CardHeader eyebrow="People" title="Support throughput" />
              {!data.employees.length ? <Empty title="No resolved cases in this period" /> : (
                <Table>
                  <thead><tr><Th>Employee</Th><Th className="text-right">Resolved</Th><Th className="text-right">Reopened</Th><Th className="text-right">Avg hours</Th></tr></thead>
                  <tbody>
                    {data.employees.map((e: any) => (
                      <tr key={e.employeeId}>
                        <Td className="text-[13px]">{e.name}</Td>
                        <Td className="text-right font-mono">{e.resolved}</Td>
                        <Td className="text-right font-mono text-signal">{e.reopened}</Td>
                        <Td className="text-right font-mono text-muted-foreground">{e.avgResolutionHours != null ? e.avgResolutionHours.toFixed(1) : '—'}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  )
}
