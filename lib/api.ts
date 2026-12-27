'use client'

import useSWR, { type SWRConfiguration } from 'swr'

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function readCookie(name: string): string {
  if (typeof document === 'undefined') return ''
  for (const part of document.cookie.split(';')) {
    const idx = part.indexOf('=')
    if (idx < 0) continue
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim())
  }
  return ''
}

export async function api<T = any>(
  path: string,
  opts: { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown; keepalive?: boolean } = {},
): Promise<T> {
  const method = opts.method ?? (opts.body !== undefined ? 'POST' : 'GET')
  const headers: Record<string, string> = {}
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') headers['x-csrf-token'] = readCookie('skyline_csrf')
  let res: Response
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'include',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      keepalive: opts.keepalive,
    })
  } catch {
    throw new ApiError('Network error — check your connection and try again', 0, 'network_error')
  }
  let payload: any = null
  try {
    payload = await res.json()
  } catch {
    payload = null
  }
  if (!res.ok || !payload?.ok) {
    const message = payload?.error?.message || `Request failed (${res.status})`
    throw new ApiError(message, res.status, payload?.error?.code ?? 'request_failed', payload?.error?.details)
  }
  return payload.data as T
}

export const fetcher = <T = any>(path: string): Promise<T> => api<T>(path)

export function useApi<T = any>(
  path: string | null,
  config: SWRConfiguration = {},
  refreshIntervalMs = 0,
) {
  const swr = useSWR<T>(path, fetcher, {
    revalidateOnFocus: true,
    shouldRetryOnError: false,
    refreshInterval: refreshIntervalMs,
    ...config,
  })
  return { ...swr, data: swr.data }
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.details && Array.isArray((err.details as any).failing)) {
      const failing = (err.details as any).failing as { detail: string }[]
      return `${err.message}: ${failing.map((f) => f.detail).join(' · ')}`
    }
    return err.message
  }
  if (err instanceof Error) return err.message
  return 'Something went wrong'
}
