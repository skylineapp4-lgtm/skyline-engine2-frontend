const ZERO_DECIMAL = new Set(['JPY', 'KRW', 'VND'])
const THREE_DECIMAL = new Set(['KWD', 'BHD', 'OMR'])

export function minorUnitsPerMajor(currency: string): number {
  const c = (currency || 'USD').toUpperCase()
  if (ZERO_DECIMAL.has(c)) return 1
  if (THREE_DECIMAL.has(c)) return 1000
  return 100
}

export function majorToMinor(amount: number, currency: string): number {
  return Math.round(amount * minorUnitsPerMajor(currency))
}

export function formatMoney(minor: number | null | undefined, currency = 'USD'): string {
  if (minor === null || minor === undefined || Number.isNaN(minor)) return '—'
  const per = minorUnitsPerMajor(currency)
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: per === 1 ? 0 : per === 1000 ? 3 : 2,
    }).format(minor / per)
  } catch {
    return `${(minor / per).toFixed(2)} ${currency}`
  }
}

export const SUPPORTED_CURRENCIES = ['USD', 'GBP', 'CAD', 'AUD', 'NGN', 'EUR'] as const
