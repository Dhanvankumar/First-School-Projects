import { useEffect, type ReactNode } from 'react'
import { useUiStore } from '@/store/uiStore'

export function useResolvedTheme(): 'light' | 'dark' {
  return useUiStore((state) => state.theme)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useResolvedTheme()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#191A1B' : '#F4F7FC')
    try {
      localStorage.setItem('asgg-theme', theme)
    } catch {
      /* storage unavailable (private mode) — the theme still applies */
    }
  }, [theme])

  return children
}
