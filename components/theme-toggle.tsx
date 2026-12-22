"use client"

import { MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAnimatedTheme } from "@/components/theme-provider"

/** One click flips light and dark. (Pressing "D" does the same.) */
export function ThemeToggle({
  variant = "ghost",
  className,
}: {
  variant?: "ghost" | "outline"
  className?: string
}) {
  const toggleTheme = useAnimatedTheme()
  return (
    <Button
      variant={variant}
      size="icon"
      className={className}
      onClick={toggleTheme}
    >
      {/* Icon follows the resolved theme through CSS, so it never mismatches on load. */}
      <SunIcon className="rotate-0 scale-100 transition-transform duration-300 dark:hidden" />
      <MoonIcon className="hidden dark:block" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}
