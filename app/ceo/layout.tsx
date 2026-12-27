import { AppShell } from '@/components/app-shell'

export default function CeoLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="ceo">{children}</AppShell>
}
