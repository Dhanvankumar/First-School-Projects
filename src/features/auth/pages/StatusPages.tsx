import { Compass, Lock, ShieldX, type LucideIcon } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { BrandMark } from '@/components/common/BrandMark'
import { Button } from '@/components/ui/button'

function StatusLayout({
  code,
  icon: Icon,
  title,
  message,
}: {
  code: string
  icon: LucideIcon
  title: string
  message: string
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <BrandMark className="size-10" />
      <div className="mt-4 flex size-14 items-center justify-center rounded-full bg-gold-soft text-gold-foreground dark:text-gold">
        <Icon className="size-6" aria-hidden />
      </div>
      <p className="font-display text-sm font-semibold tracking-[0.2em] text-muted-foreground">{code}</p>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="max-w-md text-muted-foreground">{message}</p>
      <Button asChild className="mt-2">
        <Link to="/">Go to home page</Link>
      </Button>
    </main>
  )
}

export function UnauthorizedPage() {
  return (
    <StatusLayout
      code="401"
      icon={Lock}
      title="Please sign in"
      message="You need to be signed in to view this page."
    />
  )
}

export function ForbiddenPage() {
  return (
    <StatusLayout
      code="403"
      icon={ShieldX}
      title="You don't have access"
      message="Your role does not include this area. If you think this is a mistake, contact your administrator."
    />
  )
}

export function NotFoundPage() {
  return (
    <StatusLayout
      code="404"
      icon={Compass}
      title="Page not found"
      message="The page you are looking for doesn't exist or has moved."
    />
  )
}

/** Router-level error element (failed lazy chunk, thrown loader error, render crash). */
export function RouteErrorPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  const chunkFailed = error instanceof Error && /dynamically imported module|Loading chunk/i.test(error.message)
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <BrandMark className="size-10" />
      <h1 className="mt-4 text-2xl font-bold">
        {chunkFailed ? 'A new version is available' : 'Something went wrong'}
      </h1>
      <p className="max-w-md text-muted-foreground">
        {chunkFailed
          ? 'The app was updated while you had it open. Reload to continue.'
          : 'An unexpected error occurred. Reloading usually fixes it.'}
      </p>
      <div className="mt-2 flex gap-2">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        <Button asChild variant="outline">
          <Link to="/">Home</Link>
        </Button>
      </div>
    </main>
  )
}
