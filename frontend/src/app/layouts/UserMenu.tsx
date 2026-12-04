import { LogOut, Monitor, UserRound } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROLE_LABEL } from '@/constants/roles'
import { useLogout } from '@/features/auth/hooks/useAuthActions'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

export function UserMenu() {
  const user = useAuthStore((s) => s.user)
  const logout = useLogout()
  const openCommand = useUiStore((s) => s.setCommandOpen)
  if (!user) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex cursor-pointer items-center gap-2 rounded-full p-0.5 pr-2 hover:bg-accent sm:pr-3">
        <Avatar name={user.fullName} src={user.avatarUrl} />
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-36 truncate text-sm font-medium">{user.fullName}</span>
          <span className="block text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <span className="flex items-center gap-2">
            <UserRound className="size-4" aria-hidden />
            <span className="truncate text-foreground">{user.email}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => openCommand(true)}>
          <Monitor /> Command palette
          <kbd className="ml-auto text-xs text-muted-foreground">Ctrl K</kbd>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive disabled={logout.isPending} onSelect={() => logout.mutate()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
