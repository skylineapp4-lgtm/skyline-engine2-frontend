'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Check, Copy, KeyRound, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { Btn, CodeBlock, ErrorBox, Field, Input, Loading, Notice } from '@/components/ui-kit'

export function TwoFactorEnroll({ onDone }: { onDone: (recoveryCodes: string[]) => void }) {
  const [setup, setSetup] = useState<{ otpauthUrl: string; qrDataUrl: string; manualKey: string } | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const begin = useCallback(async () => {
    try {
      setError('')
      const data = await api('/auth/2fa/setup', { method: 'POST', body: {} })
      setSetup(data)
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [])

  useEffect(() => {
    void begin()
  }, [begin])

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api('/auth/2fa/confirm', { method: 'POST', body: { code: code.trim() } })
      toast.success('Two-factor authentication enabled')
      onDone(result.recoveryCodes)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (!setup) return error ? <div className="space-y-3"><ErrorBox>{error}</ErrorBox><Btn variant="outline" onClick={begin}>Try again</Btn></div> : <Loading label="Preparing authenticator setup" />

  return (
    <div className="space-y-5">
      <Notice tone="brand">
        Two-factor authentication is mandatory. Scan the QR code with an authenticator app (Google Authenticator, 1Password, Authy) and enter the 6-digit code.
      </Notice>
      <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
        <div className="rounded-xl border border-border bg-card p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qrDataUrl} alt="Authenticator QR code" className="mx-auto size-[176px] rounded-md" />
        </div>
        <div className="space-y-3">
          <div>
            <p className="mb-1 text-[13px] font-medium text-foreground">Can&apos;t scan the code? Enter this key manually</p>
            <CodeBlock className="whitespace-pre-wrap break-all">{setup.manualKey}</CodeBlock>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">Key type: time-based (TOTP), 6 digits, 30-second period.</p>
        </div>
      </div>
      <form onSubmit={confirm} className="space-y-3">
        <Field label="6-digit code" required>
          <Input
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            className="font-mono text-base tracking-[0.3em]"
            required
          />
        </Field>
        {error ? <ErrorBox>{error}</ErrorBox> : null}
        <Btn type="submit" loading={busy} className="w-full">
          <ShieldCheck className="size-4" /> Confirm and enable 2FA
        </Btn>
      </form>
    </div>
  )
}

export function TwoFactorVerify({ email, onDone }: { email?: string; onDone: (user: { role: string }) => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const verify = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api('/auth/2fa/verify', { method: 'POST', body: { code: code.trim() } })
      toast.success('Signed in')
      onDone(result.user)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={verify} className="space-y-4">
      <Notice tone="neutral">
        <span className="inline-flex items-center gap-2">
          <KeyRound className="size-4" /> {email ? `Verifying ${email}` : 'Enter the code from your authenticator app'}
        </span>
      </Notice>
      <Field label="Authentication code" hint="6-digit authenticator code, or one of your recovery codes." required>
        <Input
          autoFocus
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="123456 or ABCD-EFGH"
          className="font-mono text-base tracking-[0.18em]"
          required
        />
      </Field>
      {error ? <ErrorBox>{error}</ErrorBox> : null}
      <Btn type="submit" loading={busy} className="w-full">
        Verify and continue
      </Btn>
    </form>
  )
}

export function RecoveryCodes({ codes, onContinue }: { codes: string[]; onContinue: () => void }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'))
      setCopied(true)
      toast.success('Recovery codes copied')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Copy failed — select and copy the codes manually')
    }
  }
  return (
    <div className="space-y-4">
      <Notice tone="warn">
        Save these recovery codes somewhere safe now. Each code works once if you lose your authenticator. They will not be shown again.
      </Notice>
      <div className="grid grid-cols-2 gap-2">
        {codes.map((c) => (
          <code key={c} className="rounded-md border border-border bg-card px-3 py-2 text-center font-mono text-[13px] tracking-wide text-foreground">
            {c}
          </code>
        ))}
      </div>
      <div className="flex gap-2">
        <Btn variant="outline" onClick={copy} className="flex-1">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />} Copy codes
        </Btn>
        <Btn onClick={onContinue} className="flex-1">
          I&apos;ve saved them — continue
        </Btn>
      </div>
    </div>
  )
}
