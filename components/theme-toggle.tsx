"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const options = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
] as const

// false on the server and during hydration, true afterwards (the saved theme isn't known earlier).
const noopSubscribe = () => () => {}

/** Light / Dark / System switcher. (Pressing "D" also flips light and dark.) */
export function ThemeToggle({
  variant = "ghost",
  className,
}: {
  variant?: "ghost" | "outline"
  className?: string
}) {
  const { theme, setTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant={variant} size="icon" className={className} />}
      >
        {/* Icon follows the resolved theme through CSS, so it never mismatches on load. */}
        <SunIcon className="dark:hidden" />
        <MoonIcon className="hidden dark:block" />
        <span className="sr-only">Change theme</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        {options.map(({ value, label, icon: Icon }) => (
          <DropdownMenuItem key={value} onClick={() => setTheme(value)}>
            <Icon />
            {label}
            {mounted && theme === value && <CheckIcon className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
