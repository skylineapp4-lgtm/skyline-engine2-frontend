'use client'

import Link from 'next/link'
import { toast } from 'sonner'
import { Bell, CheckCheck } from 'lucide-react'
import { api, errorMessage, useApi } from '@/lib/api'
import { Badge, Btn, Card, Empty, ErrorBox, Loading, PageHeader, statusTone } from '@/components/ui-kit'

function relative(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function NotificationsView() {
  const { data, error, isLoading, mutate } = useApi<{ notifications: any[]; unread: number }>('/notifications', {}, 20_000)

  const markAll = async () => {
    try {
      await api('/notifications/read-all', { method: 'POST', body: {} })
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const markOne = async (id: string) => {
    try {
      await api(`/notifications/${id}/read`, { method: 'POST', body: {} })
      mutate()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Critical alerts, approvals, escalations and work updates. Unread items are highlighted."
        action={
          data?.unread ? (
            <Btn variant="outline" size="sm" onClick={markAll}>
              <CheckCheck className="size-4" /> Mark all read
            </Btn>
          ) : undefined
        }
      />
      {error ? <ErrorBox>{errorMessage(error)}</ErrorBox> : null}
      <Card>
        {isLoading ? (
          <Loading />
        ) : !data?.notifications?.length ? (
          <Empty title="No notifications yet">Alerts from agents, payments, delivery and support will appear here.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {data.notifications.map((n) => (
              <li key={n.id} className={n.readAt ? 'px-4 py-3 sm:px-5' : 'bg-brand-soft/40 px-4 py-3 sm:px-5'}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={statusTone(n.priority)}>{n.priority}</Badge>
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">{n.type.replace(/_/g, ' ')}</span>
                      <span className="text-[11px] text-muted-foreground">{relative(n.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-[14px] font-medium text-foreground">{n.title}</p>
                    {n.body ? <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground text-pretty">{n.body}</p> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {n.link ? (
                      <Link href={n.link} className="text-[12.5px] font-medium text-brand hover:underline" onClick={() => !n.readAt && markOne(n.id)}>
                        Open
                      </Link>
                    ) : null}
                    {!n.readAt ? (
                      <button className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => markOne(n.id)} aria-label="Mark as read">
                        <Bell className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
