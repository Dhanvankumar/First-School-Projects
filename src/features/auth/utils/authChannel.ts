type AuthEvent = 'login' | 'logout'

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('asgg-auth') : null

/** Tell other open tabs that the session changed, so they log out / re-sync too. */
export function broadcastAuthEvent(event: AuthEvent) {
  channel?.postMessage(event)
}

export function onAuthEvent(listener: (event: AuthEvent) => void) {
  if (!channel) return () => {}
  const handler = (e: MessageEvent<AuthEvent>) => listener(e.data)
  channel.addEventListener('message', handler)
  return () => channel.removeEventListener('message', handler)
}
