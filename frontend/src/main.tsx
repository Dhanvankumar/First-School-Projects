import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/styles/globals.css'

async function enableMocking() {
  // Dev-only mock API; the dynamic import (and all mock data) is dropped from
  // production bundles because import.meta.env.DEV is statically false there.
  // Written inline (not via env.ts) so Vite can statically drop the import.
  if (!import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS !== 'true') return
  const { worker } = await import('@/mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
}

const root = document.getElementById('root')
if (!root) throw new Error('#root element missing from index.html')

enableMocking().then(() =>
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
