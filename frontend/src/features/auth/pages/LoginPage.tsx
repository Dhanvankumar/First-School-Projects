import { BarChart3, BookOpen, Building2, GraduationCap, Play, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { useLocation } from 'react-router'
import { BrandMark } from '@/components/common/BrandMark'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { env } from '@/constants/env'
import { useAuthStore } from '@/store/authStore'
import { LoginForm } from '../components/LoginForm'

const HIGHLIGHTS = [
  { icon: Building2, text: 'Every mini school managed from one place' },
  { icon: BookOpen, text: 'Video lessons, PDF notes and exams for every class' },
  { icon: BarChart3, text: 'Live attendance and performance analytics' },
  { icon: ShieldCheck, text: 'Role-based access for admins, teachers, students and parents' },
]

export function LoginPage() {
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const endReason = useAuthStore((s) => s.endReason)

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.08fr_0.92fr]">
      <aside className="education-hero relative hidden overflow-hidden p-10 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between xl:p-12">
        <div className="relative z-10 flex items-center gap-3">
          <BrandMark className="size-10" />
          <div className="leading-tight">
            <p className="font-display text-lg font-bold tracking-wide">ARUN SIR</p>
            <p className="text-xs font-semibold tracking-[0.22em] text-lime">GANGA GHAAT</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="education-kicker mb-5 inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/10 px-3 py-1.5 text-xs font-semibold text-lime">
            <Sparkles className="size-3.5" />
            Learning without limits
          </div>
          <h1 className="education-headline text-4xl leading-[1.02] font-bold text-[#1b2638] dark:text-[#d8d4c9] xl:text-5xl">
            One platform for every school in the <span className="text-lime">Ganga Ghaat</span> network.
          </h1>
          <ul className="mt-7 grid gap-3">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm font-medium text-[#435168] dark:text-[#b2ada2]">
                <span className="flex size-8 items-center justify-center rounded-lg border border-lime/15 bg-lime/10 text-lime">
                  <Icon className="size-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="education-visual" aria-hidden>
          <div className="education-orbit orbit-one" />
          <div className="education-orbit orbit-two" />
          <div className="floating-card card-book">
            <BookOpen />
          </div>
          <div className="floating-card card-video">
            <Play fill="currentColor" />
          </div>
          <div className="floating-card card-users">
            <Users />
          </div>
          <div className="education-book">
            <div className="book-pages" />
            <div className="book-spine" />
            <GraduationCap className="book-cap" />
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#526176] dark:text-[#b2ada2]">© {new Date().getFullYear()} Arun Sir Ganga Ghaat</p>
      </aside>

      <main className="login-backdrop flex flex-col">
        <div className="flex justify-end p-4">
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-16 sm:px-6">
          <div className="chat-glass-panel w-full max-w-md rounded-3xl border p-5 sm:p-8">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <BrandMark className="size-10" />
              <div className="leading-tight">
                <p className="font-display font-bold tracking-wide">ARUN SIR</p>
                <p className="text-[11px] font-semibold tracking-[0.2em] text-gold">GANGA GHAAT</p>
              </div>
            </div>
            <h2 className="text-2xl font-bold">Sign in</h2>
            <p className="mt-1 mb-6 text-sm text-foreground/75">
              Use the account your school or the platform team gave you.
            </p>
            {endReason === 'expired' && (
              <p role="status" className="mb-4 rounded-lg bg-warning-soft p-3 text-sm text-warning">
                Your session expired. Please sign in again.
              </p>
            )}
            <LoginForm redirectTo={from} />
            {env.enableMocks && (
              <div className="mt-6 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                <p className="font-medium text-foreground">Mock API is on (development only)</p>
                <p className="mt-1">
                  Sign in as <code>superadmin@asgg.in</code>, <code>schooladmin@asgg.in</code>,{' '}
                  <code>teacher@asgg.in</code>, <code>student@asgg.in</code> or <code>parent@asgg.in</code> with
                  password <code>Password@123</code>.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
