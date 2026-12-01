import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Command } from 'cmdk'
import { LogOut, Moon, Search, Sun } from 'lucide-react'
import { useNavigate } from 'react-router'
import { DialogOverlay } from '@/components/ui/dialog'
import { visibleNavigation } from '@/constants/navigation'
import { useLogout } from '@/features/auth/hooks/useAuthActions'
import { useHotkey } from '@/hooks/useHotkey'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

/**
 * Predictable matching: every typed word must appear in the label or keywords.
 * Labels that start with the query rank first. (cmdk's default fuzzy scorer
 * can rank "Schools" above "Audit log" for "audit".)
 */
function paletteFilter(value: string, search: string, keywords?: string[]) {
  const query = search.trim().toLowerCase()
  if (!query) return 1
  const label = value.toLowerCase()
  const haystack = [label, ...(keywords ?? [])].join(' ').toLowerCase()
  if (!query.split(/\s+/).every((word) => haystack.includes(word))) return 0
  if (label.startsWith(query)) return 1
  return label.includes(query) ? 0.8 : 0.5
}

const itemClass =
  'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm data-[selected=true]:bg-accent [&_svg]:size-4 [&_svg]:text-muted-foreground'

/** Ctrl/⌘+K: jump to any page the user can access, switch theme, sign out. */
export function CommandPalette() {
  const open = useUiStore((s) => s.commandOpen)
  const setOpen = useUiStore((s) => s.setCommandOpen)
  const setTheme = useUiStore((s) => s.setTheme)
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()
  const logout = useLogout()

  useHotkey('k', () => setOpen(!useUiStore.getState().commandOpen))

  if (!user) return null
  const sections = visibleNavigation(user.role, user.permissions)

  const run = (action: () => void) => {
    setOpen(false)
    action()
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogOverlay />
        <DialogPrimitive.Content className="fixed top-[15vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border bg-popover shadow-2xl">
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Search pages and actions. Use arrow keys to move and Enter to select.
          </DialogPrimitive.Description>
          <Command loop filter={paletteFilter}>
            <div className="flex items-center gap-2 border-b px-4">
              <Search className="size-4 text-muted-foreground" aria-hidden />
              <Command.Input
                autoFocus
                placeholder="Search pages and actions…"
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            <Command.List className="max-h-[50vh] overflow-y-auto p-2">
              <Command.Empty className="py-8 text-center text-sm text-muted-foreground">No results.</Command.Empty>
              {sections.map((section) => (
                <Command.Group
                  key={section.title}
                  heading={section.title}
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  {section.items.map((item) => (
                    <Command.Item
                      key={item.to}
                      value={`${item.label} ${section.title}`}
                      keywords={item.keywords}
                      onSelect={() => run(() => navigate(item.to))}
                      className={itemClass}
                    >
                      <item.icon aria-hidden /> {item.label}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
              <Command.Group
                heading="Theme"
                className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                <Command.Item onSelect={() => run(() => setTheme('light'))} className={itemClass}>
                  <Sun aria-hidden /> Light theme
                </Command.Item>
                <Command.Item onSelect={() => run(() => setTheme('dark'))} className={itemClass}>
                  <Moon aria-hidden /> Midnight Navy theme
                </Command.Item>
              </Command.Group>
              <Command.Group
                heading="Actions"
                className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                <Command.Item value="sign out logout" onSelect={() => run(() => logout.mutate())} className={itemClass}>
                  <LogOut aria-hidden /> Sign out
                </Command.Item>
              </Command.Group>
            </Command.List>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
