/**
 * The UI talks to its own origin (`/api/v1/...`); Next.js proxies those requests to the
 * backend set in BACKEND_URL. Keeping the API behind a same-origin proxy means the backend's
 * session/CSRF cookies stay first-party, so no CORS or cross-site cookie setup is needed.
 */
const backendUrl = (process.env.BACKEND_URL || '').replace(/\/+$/, '')

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    if (!backendUrl) return []
    return [{ source: '/api/v1/:path*', destination: `${backendUrl}/api/v1/:path*` }]
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      // Next.js hydration scripts are inline; tighten with nonces when moving off report-only.
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://vitals.vercel-insights.com",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; ')
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          // The app has authenticated, state-changing UI: block cross-origin framing of the deployed site.
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          // Start report-only: review violations in the console, then switch to the enforcing header.
          { key: 'Content-Security-Policy-Report-Only', value: csp },
        ],
      },
    ]
  },
}

export default nextConfig
