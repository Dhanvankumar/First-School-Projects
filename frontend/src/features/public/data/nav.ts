export interface NavItem {
  to: string
  label: string
}

/** Always visible in the desktop navbar. */
export const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/schools', label: 'Our Schools' },
  { to: '/courses', label: 'Courses' },
  { to: '/events', label: 'Events' },
  { to: '/contact', label: 'Contact' },
]

export const ALL_NAV: NavItem[] = PRIMARY_NAV

export const APP_URL = 'https://play.google.com/store/apps/details?id=com.lyoxfz.tewspm&hl=en_ZA'
export const SITE_URL = 'https://www.arunsirgangaghat.org/'
