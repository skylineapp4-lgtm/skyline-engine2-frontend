'use client'

import { errorMessage, useApi } from '@/lib/api'
import { formatMoney } from '@/lib/money'
import { Badge, Card, CardHeader, Empty, ErrorBox, Loading, Notice, PageHeader, StatusPill } from '@/components/ui-kit'

export default function EmployeeCompensationPage() {
  const { data, error, isLoading } = useApi<{ reports: any[] }>('/compensation/reports', {}, 20_000)
  const { data: ratesData } = useApi<{ rates: any[] }>('/compensation/rates', {}, 60_000)
  const activeRate = (ratesData?.rates ?? []).find((r: any) => r.status === 'active')

  return (
    <div className="space-y-5">
      <PageHeader title="Compensation" description="Reports generated for the periods you resolved support cases. Only the CEO approves them — drafts are not payable." />
      <Notice tone="neutral">Calculated from the approved rate record: priority base amount plus the reopen penalty, per resolved case. You only see your own reports.</Notice>

      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      {isLoading && !data ? <Loading /> : !data?.reports?.length ? (
        <Card><Empty title="No compensation reports yet">Once you resolve cases and the CEO generates a report for the period, it appears here.</Empty></Card>
      ) : (
        <div className="space-y-3">
          {data.reports.map((r: any) => (
            <Card key={r._id}>
              <CardHeader
                eyebrow={`${new Date(r.periodStart).toLocaleDateString()} – ${new Date(r.periodEnd).toLocaleDateString()}`}
                title={`${formatMoney(r.totalMinor, r.currency)} · ${r.lines?.length ?? 0} case(s)`}
                description={r.decisionNote ? `CEO note: ${r.decisionNote}` : r.approvedBy ? `Decided by ${r.approvedBy}` : 'Awaiting CEO decision'}
                action={<StatusPill status={r.status} />}
              />
              <ul className="divide-y divide-border">
                {(r.lines ?? []).map((l: any, i: number) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-[12.5px] sm:px-5">
                    <span><span className="font-mono text-muted-foreground">{l.caseNumber}</span> · {l.title} <Badge tone="neutral" className="ml-1">{l.priority}</Badge></span>
                    <span className="text-right"><span className="font-mono">{formatMoney(l.amountMinor, r.currency)}</span><span className="block text-[11px] text-muted-foreground">{l.reason}</span></span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      {activeRate ? (
        <Card>
          <CardHeader eyebrow="Reference" title={`Current rate: ${activeRate.name}`} description={`Effective ${new Date(activeRate.effectiveAt).toLocaleDateString()} · reopen penalty ${formatMoney(activeRate.reopenPenaltyMinor, activeRate.currency)}`} />
          <div className="grid grid-cols-2 gap-2 px-4 py-4 sm:grid-cols-4 sm:px-5">
            {activeRate.rules.map((rule: any) => (
              <div key={rule.priority} className="rounded-md border border-border bg-muted/40 px-3 py-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{rule.priority}</p>
                <p className="font-mono text-[14px] font-semibold">{formatMoney(rule.amountMinor, activeRate.currency)}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  )
}
