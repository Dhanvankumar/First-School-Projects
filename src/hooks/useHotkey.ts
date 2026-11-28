import { useEffect, useEffectEvent } from 'react'

/** Ctrl/⌘ + key shortcut, e.g. useHotkey('k', openPalette). */
export function useHotkey(key: string, handler: () => void) {
  const onTrigger = useEffectEvent(handler)
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === key) {
        event.preventDefault()
        onTrigger()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [key])
}
