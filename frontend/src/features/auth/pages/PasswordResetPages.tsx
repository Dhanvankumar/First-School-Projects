import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { BrandMark } from '@/components/common/BrandMark'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { passwordResetApi } from '../api/authApi'

const GLASS_FIELD = 'border-slate-900/15 bg-white/45 dark:border-white/15 dark:bg-white/[0.07]'

function Shell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="login-backdrop flex min-h-dvh flex-col">
      <div className="flex justify-end p-4">
        <ThemeToggle />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-16 sm:px-6">
        <div className="chat-glass-panel w-full max-w-md rounded-3xl border p-5 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <BrandMark className="size-10" />
            <div className="leading-tight">
              <p className="font-display font-bold tracking-wide">ARUN SIR</p>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-gold">GANGA GHAAT</p>
            </div>
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 mb-6 text-sm text-foreground/75">{intro}</p>
          {children}
          <Link to="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
            <ArrowLeft className="size-4" aria-hidden /> Back to sign in
          </Link>
        </div>
      </div>
    </main>
  )
}

function ErrorBox({ message }: { message?: string }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {message}
    </div>
  )
}

const forgotSchema = z.object({ email: z.email('Enter a valid email address').trim().toLowerCase() })

export function ForgotPasswordPage() {
  const form = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' }, mode: 'onTouched' })
  const send = useMutation({ mutationFn: (v: { email: string }) => passwordResetApi.forgot(v.email) })

  return (
    <Shell title="Forgot password?" intro="Enter your account email. If it matches an account, we will email you a link to set a new password.">
      {send.isSuccess ? (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
          If that email has an account, a reset link is on its way. It works once and expires in 30 minutes. Check your spam folder too.
        </div>
      ) : (
        <form noValidate onSubmit={form.handleSubmit((v) => send.mutate(v))} className="grid gap-4">
          <ErrorBox message={send.error?.message} />
          <Field label="Email" error={form.formState.errors.email?.message} required>
            <Input type="email" autoComplete="username" placeholder="you@school.in" className={GLASS_FIELD} {...form.register('email')} />
          </Field>
          <Button type="submit" size="lg" className="w-full bg-[#3371b7] text-white hover:bg-[#2a5f9c]" loading={send.isPending}>
            Send reset link
          </Button>
        </form>
      )}
    </Shell>
  )
}

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export function ResetPasswordPage() {
  const token = useSearchParams()[0].get('token') ?? ''
  const form = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema), defaultValues: { password: '', confirm: '' }, mode: 'onTouched' })
  const reset = useMutation({ mutationFn: (v: { password: string }) => passwordResetApi.reset(token, v.password) })
  const { errors } = form.formState

  if (!token) {
    return (
      <Shell title="Reset link missing" intro="Open the link from your email, or request a new one.">
        <Button asChild className="w-full">
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </Shell>
    )
  }

  return (
    <Shell title="Set a new password" intro="Choose a password with at least 8 characters. You will be signed out everywhere else.">
      {reset.isSuccess ? (
        <div className="grid gap-4">
          <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
            Your password has been changed.
          </div>
          <Button asChild size="lg" className="w-full bg-[#3371b7] text-white hover:bg-[#2a5f9c]">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={form.handleSubmit((v) => reset.mutate(v))} className="grid gap-4">
          <ErrorBox message={reset.error?.message} />
          <Field label="New password" error={errors.password?.message} required>
            <Input type="password" autoComplete="new-password" className={GLASS_FIELD} {...form.register('password')} />
          </Field>
          <Field label="Confirm password" error={errors.confirm?.message} required>
            <Input type="password" autoComplete="new-password" className={GLASS_FIELD} {...form.register('confirm')} />
          </Field>
          <Button type="submit" size="lg" className="w-full bg-[#3371b7] text-white hover:bg-[#2a5f9c]" loading={reset.isPending}>
            Change password
          </Button>
          {reset.error && (
            <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
              Request a new link
            </Link>
          )}
        </form>
      )}
    </Shell>
  )
}
