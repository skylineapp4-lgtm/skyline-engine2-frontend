'use client'

import Link from 'next/link'
import { ArrowRight, BadgeCheck, FileCheck2, Lock, ScanSearch, ShieldCheck, SplitSquareVertical } from 'lucide-react'
import { useApi } from '@/lib/api'
import { Badge, btnClass } from '@/components/ui-kit'

const AGENTS = [
  { key: 'manager', name: 'Central AI Manager', line: 'Coordinates agents and workflows, assigns support cases, watches progress and escalates blockers to the CEO.' },
  { key: 'assistant', name: 'Personal AI Assistant', line: 'Answers the CEO with exactly what their role may see, summarises work and proposes the next move.' },
  { key: 'prospecting', name: 'Prospecting Agent', line: 'Finds target companies only inside retrieved public sources — with verbatim evidence or nothing at all.' },
  { key: 'conversation', name: 'Conversation Agent', line: 'Handles outreach and replies, offers the free 10-company sample, gathers requirements and catches opt-outs.' },
  { key: 'sales', name: 'Sales Agent', line: 'Matches needs to approved packages, quotes only approved prices and requests CEO approval for anything custom.' },
  { key: 'order', name: 'Order Preparation Agent', line: 'Turns verified payments into research briefs, validates Engine 3 and Engine 4 output, and drives delivery.' },
]

export default function LandingPage() {
  const { data: state } = useApi<{ hasCeo: boolean; setupAllowed: boolean; requiresToken: boolean }>('/auth/bootstrap', { revalidateOnFocus: false })
  const { data: health } = useApi<{ mode: string }>('/health', { revalidateOnFocus: false })
  const hasCeo = state?.hasCeo ?? true
  const entryHref = hasCeo ? '/login' : state?.setupAllowed ? '/setup' : '/login'

  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-end gap-[3px]" aria-hidden>
            <span className="h-2.5 w-[3px] rounded-[1px] bg-brand" />
            <span className="h-4 w-[3px] rounded-[1px] bg-brand" />
            <span className="h-6 w-[3px] rounded-[1px] bg-brand" />
            <span className="h-3 w-[3px] rounded-[1px] bg-foreground/60" />
          </span>
          <span className="text-sm font-semibold tracking-[0.18em] text-foreground">SKYLINE AI</span>
        </div>
        <div className="flex items-center gap-3">
          {health ? health.mode === 'live' ? <Badge tone="ok">LIVE</Badge> : <Badge tone="warn">TEST MODE</Badge> : null}
          <Link href={entryHref} className={btnClass('navy', 'sm')}>
            {hasCeo ? 'Sign in' : 'Set up CEO account'} <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </header>

      <section className="relative mx-3 overflow-hidden rounded-2xl bg-navy text-sidebar-foreground sm:mx-6 lg:mx-auto lg:max-w-6xl">
        <div className="skyline-grid absolute inset-0" aria-hidden />
        <div className="absolute -left-32 top-10 size-[460px] rounded-full bg-brand/30 blur-[130px]" aria-hidden />
        <div className="relative z-10 grid gap-10 px-6 py-14 sm:px-10 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:px-14">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-accent/60 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.18em] text-sidebar-foreground/70">
              Autonomous B2B research operations
            </p>
            <h1 className="text-balance text-[36px] font-semibold leading-[1.08] tracking-[-0.025em] sm:text-[52px]">
              The company that researches companies — run by six agents and one CEO.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-[15.5px] leading-7 text-sidebar-foreground/72">
              Skyline AI prospects real businesses from public sources, handles the conversation, takes approved orders, verifies
              every payment with Paystack, produces evidenced PDF reports and delivers them — while the CEO keeps authority over
              pricing, approvals and everything sensitive.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={entryHref} className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand/90">
                {hasCeo ? 'Enter the command centre' : 'Create the CEO account'} <ArrowRight className="size-4" />
              </Link>
              <span className="text-[12.5px] text-sidebar-foreground/55">
                {hasCeo ? 'Password + authenticator 2FA required' : 'One-time bootstrap with a setup token'}
              </span>
            </div>
          </div>

          <div className="grid content-start gap-3" aria-label="Operating guarantees">
            {[
              { icon: ScanSearch, title: 'Evidence or nothing', body: 'Every prospect must trace back to a retrieved source with a verbatim snippet. Invented emails and fabricated companies are rejected by the backend.' },
              { icon: Lock, title: 'Payments verified server-side', body: 'A payment only counts after Paystack re-verification of reference, amount, currency and order metadata. Forged webhooks are discarded.' },
              { icon: SplitSquareVertical, title: 'Human authority preserved', body: 'Custom quotes, discounts, refunds and live activation always wait for explicit CEO approval — agents cannot approve their own work.' },
              { icon: FileCheck2, title: 'Quality gates on every order', body: 'Research must match the purchased company count; report artifacts must be valid PDFs; nothing is delivered until both checks pass.' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="rounded-xl border border-sidebar-border bg-sidebar-accent/45 p-4 backdrop-blur-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary/20 text-sidebar-primary">
                      <Icon className="size-4" />
                    </span>
                    <h2 className="text-[14.5px] font-semibold">{item.title}</h2>
                  </div>
                  <p className="mt-2 text-[13px] leading-5 text-sidebar-foreground/65 text-pretty">{item.body}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Chain of command</p>
          <h2 className="text-balance text-[28px] font-semibold tracking-[-0.02em] text-foreground sm:text-[34px]">Six agents. Clear scopes. Real accountability.</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((agent) => (
            <article key={agent.key} className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(13,26,43,0.04)]">
              <h3 className="text-[15px] font-semibold text-foreground">{agent.name}</h3>
              <p className="mt-2 text-[13.5px] leading-6 text-muted-foreground text-pretty">{agent.line}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
        <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <BadgeCheck className="size-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-semibold text-foreground">Ready when you are.</h2>
              <p className="mt-1 max-w-xl text-[13.5px] leading-5 text-muted-foreground text-pretty">
                Start in test mode: payments use Paystack test keys, outbound mail is restricted to your allowlist, and order
                fulfilment waits until every live-readiness check passes.
              </p>
            </div>
          </div>
          <Link href={entryHref} className={btnClass('primary')}>
            {hasCeo ? 'Sign in' : 'Set up CEO account'} <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
          <span className="inline-flex items-center gap-2"><ShieldCheck className="size-3.5" /> Skyline AI — autonomous operations with human oversight</span>
          <span className="font-mono text-[11px]">Audited actions · Encrypted backups · Fail-closed live mode</span>
        </div>
      </footer>
    </div>
  )
}
