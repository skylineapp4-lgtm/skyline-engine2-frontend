import * as React from 'react'
import { Loader2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export { cn }

type Tone = 'neutral' | 'brand' | 'ok' | 'warn' | 'danger' | 'navy'

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-secondary text-muted-foreground border-border',
  brand: 'bg-brand-soft text-brand border-brand/20',
  ok: 'bg-ok-soft text-ok border-ok/20',
  warn: 'bg-signal-soft text-signal border-signal/25',
  danger: 'bg-danger-soft text-danger border-danger/20',
  navy: 'bg-navy text-sidebar-foreground border-navy',
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(13,26,43,0.04)]', className)}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  description,
  action,
  eyebrow,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  eyebrow?: string
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5', className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="mb-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{eyebrow}</p> : null}
        <h2 className="text-[15px] font-semibold leading-6 text-foreground">{title}</h2>
        {description ? <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground text-pretty">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  )
}

export function Badge({ tone = 'neutral', className, children, title }: { tone?: Tone; className?: string; children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4', toneClasses[tone], className)}>
      {children}
    </span>
  )
}

const STATUS_TONES: Record<string, Tone> = {
  active: 'ok', verified: 'ok', delivered: 'ok', sent: 'ok', resolved: 'ok', closed: 'neutral', approved: 'ok', succeeded: 'ok', completed: 'ok', quality_passed: 'ok', paid: 'ok', converted: 'ok', agreed: 'ok', ready: 'ok', live: 'ok', contacted: 'brand', responded: 'brand', open: 'brand', in_progress: 'brand', assigned: 'brand', queued: 'brand', generating: 'brand', submitted: 'brand', running: 'brand', pending: 'warn', pending_payment: 'warn', initialized: 'warn', waiting_customer: 'warn', waiting_us: 'warn', waiting_for_customer: 'warn', waiting_for_internal_action: 'warn', waiting_approval: 'warn', needs_review: 'danger', failed: 'danger', dead: 'danger', mismatch: 'danger', escalated: 'danger', rejected: 'danger', suspended: 'danger', deactivated: 'neutral', not_configured: 'neutral', error: 'danger', draft: 'neutral', new: 'brand', paused: 'warn', unknown: 'neutral', in_preparation: 'brand', research_completed: 'brand', report_ready: 'brand', offer_presented: 'brand', quote_pending_approval: 'warn', requirements_gathered: 'brand', quality_failed: 'danger', abandoned: 'neutral', cancelled: 'neutral', opted_out: 'neutral', suppressed: 'neutral', blocked_test_mode: 'warn', test: 'warn', duplicate: 'neutral', superseded: 'neutral', reopened: 'warn', retired: 'neutral', archived: 'neutral', important: 'warn', critical: 'danger', normal: 'neutral', high: 'warn', low: 'neutral', escalated_: 'danger',
}

export function statusTone(status: string | null | undefined): Tone {
  if (!status) return 'neutral'
  return STATUS_TONES[status] ?? 'neutral'
}

export function humanize(value: string | null | undefined): string {
  if (!value) return '—'
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function StatusPill({ status, className }: { status: string | null | undefined; className?: string }) {
  return (
    <Badge tone={statusTone(status ?? undefined)} className={className}>
      {humanize(status)}
    </Badge>
  )
}

export function Stat({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  tone?: Tone
}) {
  return (
    <Card className="relative overflow-hidden p-4">
      <div className={cn('absolute left-0 top-0 h-full w-1', {
        neutral: 'bg-border',
        brand: 'bg-brand',
        ok: 'bg-ok',
        warn: 'bg-signal',
        danger: 'bg-danger',
        navy: 'bg-navy',
      }[tone])} />
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-mono text-2xl font-semibold leading-8 text-foreground">{value}</p>
      {hint ? <p className="mt-1 text-xs leading-4 text-muted-foreground">{hint}</p> : null}
    </Card>
  )
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-10 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {children ? <div className="max-w-md text-[13px] leading-5 text-muted-foreground text-pretty">{children}</div> : null}
    </div>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      <span>{label}…</span>
    </div>
  )
}

export function ErrorBox({ children }: { children: React.ReactNode }) {
  if (!children) return null
  return <div className="rounded-md border border-danger/25 bg-danger-soft px-3 py-2 text-[13px] leading-5 text-danger">{children}</div>
}

export function Notice({ tone = 'brand', children, className }: { tone?: 'brand' | 'warn' | 'ok' | 'neutral' | 'danger'; children: React.ReactNode; className?: string }) {
  const map = {
    brand: 'border-brand/20 bg-brand-soft text-brand',
    warn: 'border-signal/25 bg-signal-soft text-signal',
    ok: 'border-ok/20 bg-ok-soft text-ok',
    neutral: 'border-border bg-muted text-muted-foreground',
    danger: 'border-danger/20 bg-danger-soft text-danger',
  }
  return <div className={cn('rounded-lg border px-3 py-2 text-[13px] leading-5', map[tone], className)}>{children}</div>
}

type BtnVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'navy'
type BtnSize = 'sm' | 'md' | 'xs'

export function btnClass(variant: BtnVariant = 'primary', size: BtnSize = 'md', className?: string) {
  const base = 'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50'
  const sizes: Record<BtnSize, string> = {
    xs: 'h-7 px-2 text-xs',
    sm: 'h-8 px-2.5 text-[13px]',
    md: 'h-9 px-3.5 text-sm',
  }
  const variants: Record<BtnVariant, string> = {
    primary: 'bg-brand text-white shadow-[0_1px_1px_rgba(13,26,43,0.12)] hover:bg-brand/90',
    secondary: 'bg-secondary text-foreground hover:bg-secondary/75',
    outline: 'border border-border bg-card text-foreground hover:bg-muted',
    ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground',
    danger: 'bg-danger text-white hover:bg-danger/90',
    navy: 'bg-navy text-sidebar-foreground hover:bg-navy/90',
  }
  return cn(base, sizes[size], variants[variant], className)
}

export function Btn({
  variant = 'primary',
  size = 'md',
  loading,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; loading?: boolean }) {
  return (
    <button className={btnClass(variant, size, className)} disabled={rest.disabled || loading} {...rest}>
      {loading ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  )
}

export function Field({
  label,
  hint,
  required,
  children,
  className,
}: {
  label: React.ReactNode
  hint?: React.ReactNode
  required?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1 flex items-baseline justify-between gap-2 text-[13px] font-medium text-foreground">
        <span>
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </span>
      </span>
      {children}
      {hint ? <span className="mt-1 block text-xs leading-4 text-muted-foreground">{hint}</span> : null}
    </label>
  )
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn('field-input', props.className)} />
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn('field-textarea', props.className)} />
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn('field-input pr-8', props.className)} />
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  wide?: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/45 p-4 pt-[8vh] backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={cn('w-full rounded-xl border border-border bg-card shadow-xl', wide ? 'max-w-3xl' : 'max-w-lg')} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4 thin-scroll">{children}</div>
      </div>
    </div>
  )
}

export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('w-full overflow-x-auto thin-scroll', className)}>
      <table className="w-full border-collapse text-left text-[13px]">{children}</table>
    </div>
  )
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn('whitespace-nowrap border-b border-border bg-muted/50 px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground', className)}>{children}</th>
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn('border-b border-border/70 px-4 py-2.5 align-middle text-foreground', className)}>{children}</td>
}

export function KeyVal({ label, children, className }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('grid grid-cols-[120px_1fr] gap-2 py-1.5 text-[13px]', className)}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-foreground">{children}</dd>
    </div>
  )
}

export function PageHeader({ title, description, action }: { title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-[-0.01em] text-foreground sm:text-2xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-[13.5px] leading-5 text-muted-foreground text-pretty">{description}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  )
}

export function Tabs({ tabs, value, onChange }: { tabs: { key: string; label: string }[]; value: string; onChange: (key: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            'rounded-md px-3 py-1.5 text-[13px] font-medium transition',
            value === t.key ? 'bg-navy text-sidebar-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function CodeBlock({ children, className }: { children: React.ReactNode; className?: string }) {
  return <pre className={cn('overflow-x-auto rounded-lg border border-border bg-navy p-3 font-mono text-[11.5px] leading-5 text-sidebar-foreground thin-scroll', className)}>{children}</pre>
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{children}</p>
}
