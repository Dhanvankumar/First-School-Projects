import { Toaster as Sonner } from 'sonner'
import { useResolvedTheme } from '@/app/providers/ThemeProvider'

export function Toaster() {
  const theme = useResolvedTheme()
  return (
    <Sonner
      theme={theme}
      position="top-right"
      richColors
      closeButton
      toastOptions={{ classNames: { toast: 'font-sans' } }}
    />
  )
}
