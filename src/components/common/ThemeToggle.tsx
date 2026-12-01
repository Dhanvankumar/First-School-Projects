import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useResolvedTheme } from '@/app/providers/ThemeProvider'
import { useUiStore } from '@/store/uiStore'

export function ThemeToggle() {
  const theme = useResolvedTheme()
  const setTheme = useUiStore((state) => state.setTheme)

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      {theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </Button>
  )
}
