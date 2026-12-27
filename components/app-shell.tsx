'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import useSWR from 'swr'
import { toast } from 'sonner'
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Building2,
  CreditCard,
  Handshake,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  Tag,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { api, ApiError, fetcher } from '@/lib/api'
import { homeFor, useMe } from '@/components/session'
import { Badge, cn, Loading } from '@/components/ui-kit'

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  exact?: boolean
}
interface NavGroup {
  label: string
  items: NavItem[]
}

const CEO_NAV: NavGroup[] = [
  {
    label: 'Command',
    items: [
      { href: '/ceo', label: 'Overview', icon: LayoutDashboard, exact: true },
      { href: '/ceo/agents', label: 'AI agents', icon: Bot },
      { href: '/ceo/approvals', label: 'Approvals', icon: ShieldCheck },
    ],
  },
  {
    label: 'Revenue pipeline',
    items: [
      { href: '/ceo/prospects', label: 'Prospects', icon: Building2 },
      { href: '/ceo/conversations', label: 'Conversations', icon: MessageSquare },
      { href: '/ceo/deals', label: 'Deals', icon: Handshake },
      { href: '/ceo/pricing', label: 'Packages & pricing', icon: Tag },
    ],
  },
  {
    label: 'Fulfilment',
    items: [
      { href: '/ceo/orders', label: 'Orders', icon: Package },
      { href: '/ceo/payments', label: 'Payments', icon: CreditCard },
      { href: '/ceo/support', label: 'Support cases', icon: LifeBuoy },
    ],
  },
  {
    label: 'Organisation',
    items: [
      { href: '/ceo/employees', label: 'Employees & roles', icon: Users },
      { href: '/ceo/compensation', label: 'Compensation', icon: Wallet },
      { href: '/ceo/messages', label: 'Messages', icon: Send },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { href: '/ceo/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/ceo/knowledge', label: 'Knowledge & policies', icon: BookOpen },
      { href: '/ceo/customers', label: 'Customers', icon: UserCog },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/ceo/system', label: 'Health & backups', icon: Activity },
      { href: '/ceo/settings', label: 'Settings', icon: Settings },
      { href: '/ceo/audit', label: 'Audit log', icon: ScrollText },
    ],
  },
]

const EMPLOYEE_NAV: NavGroup[] = [
  {
    label: 'My work',
    items: [
      { href: '/employee', label: 'Overview', icon: LayoutDashboard, exact: true },
      { href: '/employee/cases', label: 'My cases', icon: LifeBuoy },
      { href: '/employee/messages', label: 'Messages', icon: Send },
    ],
  },
  {
    label: 'Company',
    items: [
      { href: '/employee/policies', label: 'Policies & notices', icon: BookOpen },
      { href: '/employee/compensation', label: 'Compensation', icon: Wallet },
      { href: '/employee/notifications', label: 'Notifications', icon: Bell },
    ],
  },
]

function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-end gap-[3px]', className)} aria-hidden>
      <span className="h-2 w-[3px] rounded-[1px] bg-sidebar-primary" />
      <span className="h-3.5 w-[3px] rounded-[1px] bg-sidebar-primary" />
      <span className="h-5 w-[3px] rounded-[1px] bg-sidebar-primary" />
      <span className="h-2.5 w-[3px] rounded-[1px] bg-sidebar-foreground/70" />
    </span>
  )
}

export function AppShell({ role, children }: { role: 'ceo' | 'employee'; children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: me, error, isLoading } = useMe()
  const { data: health } = useSWR<{ mode: string; workerHeartbeat: string | null }>('/health', fetcher, { refreshInterval: 15_000 })
  const { data: notifications } = useSWR<{ unread: number }>('/notifications', fetcher, { refreshInterval: 30_000 })
  const { data: dashboard } = useSWR<any>(role === 'ceo' ? '/dashboard' : null, fetcher, { refreshInterval: 30_000 })
  const [menuOpen, setMenuOpen] = useState(false)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (error instanceof ApiError) {
      if (error.status === 401 && error.code === 'mfa_required') router.replace('/login')
      else if (error.status === 401) router.replace('/login')
    }
  }, [error, router])

  useEffect(() => {
    if (me && me.session.kind !== role) router.replace(homeFor(me.session.kind))
  }, [me, role, router])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  const nav = role === 'ceo' ? CEO_NAV : EMPLOYEE_NAV
  const workerFresh = health?.workerHeartbeat ? Date.now() - new Date(health.workerHeartbeat).getTime() < 90_000 : false
  const minutesLeft = me ? Math.max(0, Math.floor((new Date(me.session.expiresAt).getTime() - now) / 60_000)) : null

  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST', body: {} })
    } catch {
      // ignore — cookies are cleared server side when possible
    }
    toast.success('Signed out')
    router.replace('/login')
  }

  const sidebar = useMemo(
    () => (
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2.5 px-5 pb-5 pt-5">
          <BrandMark className="h-6" />
          <div className="leading-none">
            <p className="text-[15px] font-semibold tracking-[0.16em] text-sidebar-foreground">SKYLINE</p>
            <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.24em] text-sidebar-foreground/55">AI Operations</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4 thin-scroll" aria-label="Primary">
          {nav.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="mb-1 px-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-sidebar-foreground/40">{group.label}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
                  const Icon = item.icon
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          'group flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition',
                          active
                            ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--sidebar-primary)]'
                            : 'text-sidebar-foreground/72 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                        )}
                        aria-current={active ? 'page' : undefined}
                      >
                        <Icon className={cn('size-4 shrink-0', active ? 'text-sidebar-primary' : 'text-sidebar-foreground/50 group-hover:text-sidebar-foreground/80')} />
                        <span className="truncate">{item.label}</span>
                        {item.href === '/ceo/approvals' && dashboard?.metrics?.pendingApprovals > 0 ? (
                          <span className="ml-auto rounded-full bg-signal px-1.5 font-mono text-[10px] font-semibold leading-4 text-white">{dashboard.metrics.pendingApprovals}</span>
                        ) : null}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-sidebar-border px-4 py-3">
          <p className="truncate text-[12.5px] font-medium text-sidebar-foreground">{me?.user.name ?? '—'}</p>
          <p className="truncate text-[11px] text-sidebar-foreground/50">{me?.roleName ?? ''}</p>
          <button onClick={logout} className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-sidebar-foreground/70 transition hover:text-sidebar-foreground">
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      </div>
    ),
    [nav, pathname, me, dashboard, logout],
  )

  if (error instanceof ApiError && error.status === 401) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loading label="Redirecting to sign in" />
      </div>
    )
  }
  if (isLoading || !me) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loading label="Loading workspace" />
      </div>
    )
  }
  if (me.session.kind !== role) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loading label="Redirecting" />
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[236px_1fr]">
      <aside className="sticky top-0 hidden h-dvh bg-sidebar lg:block">{sidebar}</aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[264px] bg-sidebar shadow-xl">
            <button className="absolute right-3 top-4 rounded p-1 text-sidebar-foreground/70" onClick={() => setMenuOpen(false)} aria-label="Close menu">
              <X className="size-4" />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 sm:px-5 lg:px-8">
            <button className="rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Menu className="size-5" />
            </button>

            <div className="flex items-center gap-2">
              {health?.mode === 'live' ? (
                <Badge tone="ok" className="gap-1.5">
                  <span className="size-1.5 rounded-full bg-ok" /> LIVE
                </Badge>
              ) : (
                <Badge tone="warn" className="gap-1.5">
                  <span className="size-1.5 rounded-full bg-signal" /> TEST MODE
                </Badge>
              )}
              <span className="hidden items-center gap-1.5 text-[11.5px] text-muted-foreground sm:inline-flex">
                <Activity className={cn('size-3.5', workerFresh ? 'text-ok' : 'text-signal')} />
                {workerFresh ? 'Worker active' : 'Worker offline'}
                {health?.workerHeartbeat ? (
                  <span className="font-mono text-[10.5px] text-muted-foreground/80">
                    {Math.max(0, Math.floor((Date.now() - new Date(health.workerHeartbeat).getTime()) / 1000))}s ago
                  </span>
                ) : null}
              </span>
              {role === 'ceo' && dashboard?.aiOperationsPaused ? <Badge tone="danger">AI paused</Badge> : null}
            </div>

            <div className="ml-auto flex items-center gap-1.5">
              {minutesLeft !== null ? (
                <span className={cn('hidden font-mono text-[10.5px] sm:inline', minutesLeft <= 5 ? 'text-danger' : 'text-muted-foreground')}>
                  session {minutesLeft}m
                </span>
              ) : null}
              <Link
                href={role === 'ceo' ? '/ceo/notifications' : '/employee/notifications'}
                className="relative rounded-md p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label={`Notifications${notifications?.unread ? `, ${notifications.unread} unread` : ''}`}
              >
                <Bell className="size-[18px]" />
                {notifications?.unread ? (
                  <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 font-mono text-[9.5px] font-semibold leading-4 text-white">
                    {notifications.unread > 99 ? '99+' : notifications.unread}
                  </span>
                ) : null}
              </Link>
              <div className="hidden items-center gap-2 pl-2 sm:flex">
                <div className="flex size-7 items-center justify-center rounded-full bg-navy font-mono text-[11px] font-semibold text-sidebar-foreground">
                  {me.user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                </div>
                <span className="text-[12.5px] font-medium text-foreground">{me.user.name}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-3 py-5 sm:px-5 lg:px-8 lg:py-7">{children}</main>
      </div>

    </div>
  )
}
