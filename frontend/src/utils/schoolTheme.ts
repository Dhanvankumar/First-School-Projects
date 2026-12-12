import type { CSSProperties } from 'react'

export interface SchoolThemePalette {
  label: string
  /** Main accent: buttons, links, focus rings. Readable on both light and dark pages. */
  accent: string
  /** Gradient used by banners and cards. */
  from: string
  to: string
}

/** Keep in sync with SchoolDtos.THEMES in the backend. */
export const SCHOOL_THEMES = {
  ocean: { label: 'Ocean', accent: '#2f7fd0', from: '#2f7fd0', to: '#5cc3e8' },
  emerald: { label: 'Emerald', accent: '#0f9a73', from: '#0b7d5f', to: '#4fd1a1' },
  sunset: { label: 'Sunset', accent: '#e8602c', from: '#e8602c', to: '#f7b84a' },
  royal: { label: 'Royal', accent: '#3453c4', from: '#2a44a8', to: '#6c8cf5' },
  rose: { label: 'Rose', accent: '#d6336c', from: '#c2255c', to: '#f783ac' },
  teal: { label: 'Teal', accent: '#0e8793', from: '#0b6f7a', to: '#3fd0c9' },
  amber: { label: 'Amber', accent: '#c98200', from: '#c98200', to: '#f7c948' },
  violet: { label: 'Violet', accent: '#7c3aed', from: '#6d28d9', to: '#c084fc' },
} as const satisfies Record<string, SchoolThemePalette>

export type SchoolThemeKey = keyof typeof SCHOOL_THEMES
export const SCHOOL_THEME_KEYS = Object.keys(SCHOOL_THEMES) as SchoolThemeKey[]

/** The school's chosen theme, or a stable default derived from `seed` (its id) so every school looks distinct. */
export function resolveSchoolTheme(key: string | null | undefined, seed: string): SchoolThemeKey {
  if (key && key in SCHOOL_THEMES) return key as SchoolThemeKey
  let hash = 0
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return SCHOOL_THEME_KEYS[hash % SCHOOL_THEME_KEYS.length]!
}

/** CSS variables that re-colour everything inside the element they are set on. */
export function schoolThemeStyle(key: string | null | undefined, seed: string): CSSProperties {
  const t = SCHOOL_THEMES[resolveSchoolTheme(key, seed)]
  return {
    '--primary': t.accent,
    '--primary-foreground': '#ffffff',
    '--ring': t.accent,
    '--gold': t.accent,
    '--lime': t.accent,
    '--gold-soft': `color-mix(in oklab, ${t.accent} 14%, transparent)`,
    '--lime-soft': `color-mix(in oklab, ${t.accent} 12%, transparent)`,
    '--school-accent': t.accent,
    '--school-from': t.from,
    '--school-to': t.to,
  } as CSSProperties
}
