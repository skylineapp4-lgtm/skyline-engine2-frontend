'use client'

import useSWR from 'swr'
import { fetcher } from '@/lib/api'

export interface Me {
  user: {
    id: string
    name: string
    email: string
    role: string
    permissions: string[]
    status: string
    employeeCode: string | null
    totpEnabled: boolean
    lastLoginAt: string | null
  }
  session: { id: string; kind: 'ceo' | 'employee'; mfaVerified: boolean; expiresAt: string }
  roleName: string
}

export function useMe() {
  return useSWR<Me>('/auth/me', fetcher, { shouldRetryOnError: false, refreshInterval: 60_000, revalidateOnFocus: true })
}

export function homeFor(kind: string | undefined | null): string {
  return kind === 'ceo' ? '/ceo' : '/employee'
}

export function roleLabel(role: string): string {
  const map: Record<string, string> = {
    ceo: 'Chief Executive Officer',
    support_specialist: 'Support Specialist',
    delivery_coordinator: 'Delivery Coordinator',
  }
  return map[role] ?? role
}
