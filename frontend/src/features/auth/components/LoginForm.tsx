import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Eye, EyeOff, House } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/services/http/apiError'
import { cn } from '@/utils/cn'
import { useLogin } from '../hooks/useAuthActions'
import { loginSchema, type LoginInput } from '../schemas/loginSchema'

const GLASS_FIELD = 'border-slate-900/15 bg-white/45 dark:border-white/15 dark:bg-white/[0.07]'

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [showPassword, setShowPassword] = useState(false)
  const login = useLogin(redirectTo)
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  })
  const { errors } = form.formState

  const serverMessage =
    login.error instanceof ApiError
      ? login.error.status === 401
        ? 'Incorrect email or password.'
        : login.error.status === 423
          ? 'This account is locked. Contact your school administrator.'
          : login.error.message
      : login.error?.message

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => login.mutate(values))} className="grid gap-4">
      {serverMessage && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {serverMessage}
        </div>
      )}

      <Field label="Email" error={errors.email?.message} required>
        <Input type="email" autoComplete="username" placeholder="you@school.in" className={GLASS_FIELD} {...form.register('email')} />
      </Field>

      <Field label="Password" error={errors.password?.message} required>
        <PasswordInput visible={showPassword} onToggle={() => setShowPassword((v) => !v)} {...form.register('password')} />
      </Field>

      <div className="-mt-1 text-right">
        <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
          Forgot password?
        </Link>
      </div>

      <Button type="submit" size="lg" className="mt-1 w-full bg-[#3371b7] text-white hover:bg-[#2a5f9c]" loading={login.isPending}>
        Sign in
      </Button>
      <Button asChild variant="outline" size="lg" className={cn('w-full', GLASS_FIELD)}>
        <Link to="/">
          <House aria-hidden /> Home page
        </Link>
      </Button>
    </form>
  )
}

function PasswordInput({
  visible,
  onToggle,
  ...props
}: React.ComponentProps<'input'> & { visible: boolean; onToggle: () => void }) {
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} autoComplete="current-password" className={cn('pr-10', GLASS_FIELD)} />
      <button
        type="button"
        onClick={onToggle}
        className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}
