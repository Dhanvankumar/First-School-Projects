import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { PublicFooter } from './PublicFooter'
import { PublicHeader } from './PublicHeader'

/** Header + page + footer for every public route except the home page, which has its own hero. */
export function PublicLayout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <main className="public-home">
      <PublicHeader />
      <Outlet />
      <PublicFooter />
    </main>
  )
}
