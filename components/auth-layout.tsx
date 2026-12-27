'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { fetcher } from '@/lib/api'
import { Badge } from '@/components/ui-kit'

export function AuthLayout({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode
  title: string
  subtitle?: string
}) {
  const { data: health } = useSWR<{ mode: string }>('/health', fetcher, { refreshInterval: 30_000 })

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-navy text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="skyline-grid absolute inset-0" aria-hidden />
        <div className="absolute -right-24 top-1/3 size-[420px] rounded-full bg-brand/25 blur-[120px]" aria-hidden />
        <div className="relative z-10 flex items-center gap-2.5 px-10 pt-9">
          <span className="inline-flex items-end gap-[3px]" aria-hidden>
            <span className="h-2.5 w-[3px] rounded-[1px] bg-sidebar-primary" />
            <span className="h-4 w-[3px] rounded-[1px] bg-sidebar-primary" />
            <span className="h-6 w-[3px] rounded-[1px] bg-sidebar-primary" />
            <span className="h-3 w-[3px] rounded-[1px] bg-sidebar-foreground/70" />
          </span>
          <div className="leading-none">
            <p className="text-base font-semibold tracking-[0.18em]">SKYLINE</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.26em] text-sidebar-foreground/55">AI Operations</p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl px-10 pb-4">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-sidebar-foreground/50">Command centre</p>
          <h2 className="text-balance text-[34px] font-semibold leading-[1.15] tracking-[-0.02em]">
            An operating company that runs on evidence, not optimism.
          </h2>
          <p className="mt-4 max-w-md text-pretty text-[14.5px] leading-6 text-sidebar-foreground/70">
            Six AI agents research real companies, handle conversations, prepare orders, deliver reports and support customers.
            Every action is audited, every payment is verified server-side, and every sensitive decision waits for the CEO.
          </p>
          <ul className="mt-8 space-y-3 text-[13.5px] text-sidebar-foreground/80">
            <li className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-sidebar-primary" />Evidence or nothing: prospects must trace to retrieved public sources.</li>
            <li className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-sidebar-primary" />Quotes, discounts and custom pricing always require CEO approval.</li>
            <li className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-sidebar-primary" />Payments move only after provider verification and amount reconciliation.</li>
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-3 border-t border-sidebar-border px-10 py-5 text-[11.5px] text-sidebar-foreground/50">
          <span>Protected by password + TOTP two-factor authentication</span>
          <span className="ml-auto">
            {health?.mode === 'live' ? <Badge tone="ok">LIVE MODE</Badge> : <Badge tone="warn">TEST MODE</Badge>}
          </span>
        </div>
      </section>

      <section className="flex flex-col bg-background">
        <div className="flex items-center justify-between px-5 py-5 lg:px-12">
          <Link href="/" className="inline-flex items-center gap-2 lg:hidden">
            <span className="inline-flex items-end gap-[3px]" aria-hidden>
              <span className="h-2 w-[3px] bg-brand" />
              <span className="h-3.5 w-[3px] bg-brand" />
              <span className="h-5 w-[3px] bg-brand" />
            </span>
            <span className="text-sm font-semibold tracking-[0.16em] text-foreground">SKYLINE</span>
          </Link>
          <span className="ml-auto text-[12.5px] text-muted-foreground">
            <Link href="/" className="hover:text-foreground">← Back to site</Link>
          </span>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 pb-12 pt-4 lg:items-center lg:px-12 lg:pt-0">
          <div className="w-full max-w-[420px]">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-foreground">{title}</h1>
            {subtitle ? <p className="mt-1.5 text-[14px] leading-6 text-muted-foreground text-pretty">{subtitle}</p> : null}
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </section>
    </div>
  )
}
