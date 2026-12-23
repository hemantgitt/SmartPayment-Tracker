"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  LogOutIcon,
  MoonIcon,
  Settings2Icon,
  SunIcon,
  UserRoundIcon,
} from "lucide-react"
import { toast } from "sonner"

import { logoutAction } from "@/app/actions/auth"
import { LazyProfileDialog } from "@/components/lazy-dialogs"
import { useAnimatedTheme } from "@/components/theme-provider"
import { useUser } from "@/components/user-provider"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn, initialsOf } from "@/lib/utils"

/** Phone avatar button: profile, settings, theme and log out (the desktop top bar has these; phones had none). */
export function MobileAccountMenu({ className }: { className?: string }) {
  const router = useRouter()
  const user = useUser()
  const toggleTheme = useAnimatedTheme()
  const [profileOpen, setProfileOpen] = React.useState(false)
  const [, setVersion] = React.useState(0) // re-render after the profile is saved

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Account menu"
          className={cn(
            "shrink-0 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden",
            className
          )}
        >
          <Avatar className="size-full">
            <AvatarImage src={user.image} alt={user.name} />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {initialsOf(user.name)}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col">
              <span className="text-sm font-medium text-foreground">{user.name}</span>
              <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setProfileOpen(true)}>
              <UserRoundIcon /> Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/dashboard/settings")}>
              <Settings2Icon /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={toggleTheme}>
              <SunIcon className="dark:hidden" />
              <MoonIcon className="hidden dark:block" /> Switch theme
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={async () => {
              await logoutAction()
              toast.success("Logged out")
              router.push("/login")
              router.refresh()
            }}
          >
            <LogOutIcon /> Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <LazyProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        onSaved={() => setVersion((v) => v + 1)}
      />
    </>
  )
}
