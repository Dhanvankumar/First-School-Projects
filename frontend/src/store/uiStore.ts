import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePreference = 'light' | 'dark'
export type PublicOverlay = 'menu' | 'more' | 'chat'

interface UiState {
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  commandOpen: boolean
  /** Hamburger menu or chat box on the public site; only one is open at a time. */
  publicOverlay: PublicOverlay | null
  theme: ThemePreference
  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void
  setCommandOpen: (open: boolean) => void
  setPublicOverlay: (overlay: PublicOverlay, open: boolean) => void
  setTheme: (theme: ThemePreference) => void
}

/** Non-sensitive UI preferences only; safe to persist. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      commandOpen: false,
      publicOverlay: null,
      theme: 'dark',
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      // Opening one replaces the other; closing only clears the one that asked.
      setPublicOverlay: (overlay, open) =>
        set((s) => ({ publicOverlay: open ? overlay : s.publicOverlay === overlay ? null : s.publicOverlay })),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'asgg-ui',
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed, theme: s.theme }),
    },
  ),
)
