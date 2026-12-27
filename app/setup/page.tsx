'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { api, errorMessage } from '@/lib/api'
import { AuthLayout } from '@/components/auth-layout'
import { RecoveryCodes, TwoFactorEnroll } from '@/components/auth-flow'
import { Btn, ErrorBox, Field, Input, Loading, Notice } from '@/components/ui-kit'

type Step = 'loading' | 'blocked' | 'form' | 'enroll' | 'recovery'

export default function SetupPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('loading')
  const [blockedReason, setBlockedReason] = useState('')
  const [requiresToken, setRequiresToken] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [setupToken, setSetupToken] = useState('')
  const [codes, setCodes] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const state = await api<{ hasCeo: boolean; setupAllowed: boolean; requiresToken: boolean; reason: string }>('/auth/bootstrap')
        if (state.hasCeo) {
          router.replace('/login')
          return
        }
        if (!state.setupAllowed) {
          setBlockedReason(state.reason)
          setStep('blocked')
          return
        }
        setRequiresToken(state.requiresToken)
        setStep('form')
      } catch (err) {
        setBlockedReason(errorMessage(err))
        setStep('blocked')
      }
    })()
  }, [router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/auth/setup', { method: 'POST', body: { name, email, password, setupToken: requiresToken ? setupToken : undefined } })
      toast.success('CEO account created')
      setStep('enroll')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const finish = async () => {
    try {
      const me = await api('/auth/me')
      router.replace(me.session.kind === 'ceo' ? '/ceo' : '/employee')
    } catch {
      router.replace('/login')
    }
  }

  if (step === 'loading') {
    return (
      <AuthLayout title="Create the CEO account" subtitle="Checking workspace state…">
        <Loading />
      </AuthLayout>
    )
  }

  if (step === 'blocked') {
    return (
      <AuthLayout title="Setup is not available" subtitle="The first CEO account cannot be created right now.">
        <div className="space-y-4">
          <ErrorBox>{blockedReason}</ErrorBox>
          <Notice tone="neutral">
            If a CEO account already exists, sign in instead. In production, set <span className="font-mono">CEO_SETUP_TOKEN</span> in the environment to unlock bootstrap.
          </Notice>
          <Btn variant="outline" onClick={() => router.replace('/login')} className="w-full">Go to sign in</Btn>
        </div>
      </AuthLayout>
    )
  }

  if (step === 'enroll') {
    return (
      <AuthLayout title="Secure the CEO account" subtitle="Two-factor authentication is required before the workspace opens.">
        <TwoFactorEnroll onDone={(newCodes) => { setCodes(newCodes); setStep('recovery') }} />
      </AuthLayout>
    )
  }

  if (step === 'recovery') {
    return (
      <AuthLayout title="Save your recovery codes" subtitle="The workspace is initialised: roles, six AI agents, policies and default settings are ready.">
        <RecoveryCodes codes={codes} onContinue={finish} />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Create the CEO account" subtitle="This one-time bootstrap creates the owner account and initialises the workspace. Employees are added later from inside the dashboard.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" autoComplete="name" required autoFocus />
        </Field>
        <Field label="Work email" required>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ceo@skyline.ai" autoComplete="username" required />
        </Field>
        <Field label="Password" hint="At least 12 characters with a mix of three: lowercase, uppercase, numbers, symbols." required>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </Field>
        {requiresToken ? (
          <Field label="Setup token" hint="Value of CEO_SETUP_TOKEN configured for this deployment." required>
            <Input value={setupToken} onChange={(e) => setSetupToken(e.target.value)} autoComplete="off" className="font-mono" required />
          </Field>
        ) : (
          <Notice tone="warn">CEO_SETUP_TOKEN is not set. Bootstrap is only allowed outside production.</Notice>
        )}
        {error ? <ErrorBox>{error}</ErrorBox> : null}
        <Btn type="submit" loading={busy} className="w-full">Create CEO account</Btn>
      </form>
    </AuthLayout>
  )
}
