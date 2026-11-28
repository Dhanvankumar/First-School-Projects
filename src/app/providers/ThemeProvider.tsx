import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { useUiStore } from '@/store/uiStore'

const media = () => window.matchMedia('(prefers-color-scheme: dark)')

function subscribeSystem(callback: () => void) {
  const mq = media()
  mq.addEventListener('change', callback)
  return () => mq.removeEventListener('change', callback)
}

/** The theme actually shown, resolving "system" against the OS setting. */
export function useResolvedTheme(): 'light' | 'dark' {
  const preference = useUiStore((s) => s.theme)
  const systemDark = useSyncExternalStore(subscribeSystem, () => media().matches, () => false)
  if (preference === 'system') return systemDark ? 'dark' : 'light'
  return preference
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const resolved = useResolvedTheme()
  const preference = useUiStore((s) => s.theme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
    if ((preference as string) === 'monochrome') {
      useUiStore.getState().setTheme('system')
    }
    // Mirrors the inline script in index.html that prevents a flash on reload.
    try {
      localStorage.setItem('asgg-theme', preference)
    } catch {
      /* storage unavailable (private mode) — theme still applies for this visit */
    }
  }, [resolved, preference])

  return children
}
