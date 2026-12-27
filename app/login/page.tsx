'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api, errorMessage } from '@/lib/api'
import { homeFor } from '@/components/session'
import { AuthLayout } from '@/components/auth-layout'
import { RecoveryCodes, TwoFactorEnroll, TwoFactorVerify } from '@/components/auth-flow'
import { Btn, ErrorBox, Field, Input, Loading } from '@/components/ui-kit'

type Step = 'loading' | 'login' | 'enroll' | 'verify' | 'recovery'

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('loading')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pendingEmail, setPendingEmail] = useState<string | undefined>(undefined)
  const [codes, setCodes] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const boot = await api<{ setupAllowed: boolean }>('/auth/bootstrap')
        if (boot.setupAllowed) {
          router.replace('/setup')
          return
        }
      } catch {
        // continue to login; the error surfaces there
      }
      try {
        const me = await api('/auth/me')
        if (cancelled) return
        if (me.session.mfaVerified) {
          router.replace(homeFor(me.session.kind))
          return
        }
        setPendingEmail(me.user.email)
        setStep(me.user.totpEnabled ? 'verify' : 'enroll')
      } catch {
        if (!cancelled) setStep('login')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api<{ stage: '2fa_setup' | '2fa_verify'; user: { email: string } }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      setPendingEmail(result.user.email)
      setPassword('')
      setStep(result.stage === '2fa_setup' ? 'enroll' : 'verify')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const finish = useCallback(async () => {
    try {
      const me = await api('/auth/me')
      router.replace(homeFor(me.session.kind))
    } catch {
      router.replace('/login')
    }
  }, [router])

  if (step === 'loading') {
    return (
      <AuthLayout title="Sign in" subtitle="Checking your session…">
        <Loading />
      </AuthLayout>
    )
  }

  if (step === 'login') {
    return (
      <AuthLayout title="Sign in to Skyline AI" subtitle="Use the work email and password provided to you. Two-factor verification follows immediately.">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Work email" required>
            <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@skyline.ai" required autoFocus />
          </Field>
          <Field label="Password" required>
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" required />
          </Field>
          {error ? <ErrorBox>{error}</ErrorBox> : null}
          <Btn type="submit" loading={busy} className="w-full">
            Continue
          </Btn>
          <p className="text-center text-xs leading-5 text-muted-foreground">
            CEO first-time setup? Open <span className="font-mono text-foreground">/setup</span> with your setup token.
          </p>
        </form>
      </AuthLayout>
    )
  }

  if (step === 'enroll') {
    return (
      <AuthLayout title="Set up two-factor authentication" subtitle="Your password was accepted. Enrol an authenticator now — access is not granted until 2FA is active.">
        <TwoFactorEnroll onDone={(newCodes) => { setCodes(newCodes); setStep('recovery') }} />
      </AuthLayout>
    )
  }

  if (step === 'recovery') {
    return (
      <AuthLayout title="Save your recovery codes" subtitle="You are now signed in. Store these one-time codes securely.">
        <RecoveryCodes codes={codes} onContinue={finish} />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Two-factor verification" subtitle="Enter the current code from your authenticator app.">
      <TwoFactorVerify email={pendingEmail} onDone={(user) => router.replace(homeFor(user.role === 'ceo' ? 'ceo' : 'employee'))} />
    </AuthLayout>
  )
}
