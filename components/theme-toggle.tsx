"use client"

import { useTheme } from "next-themes"
import { MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

/** One click flips light and dark. (Pressing "D" does the same.) */
export function ThemeToggle({
  variant = "ghost",
  className,
}: {
  variant?: "ghost" | "outline"
  className?: string
}) {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button
      variant={variant}
      size="icon"
      className={className}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {/* Icon follows the resolved theme through CSS, so it never mismatches on load. */}
      <SunIcon className="dark:hidden" />
      <MoonIcon className="hidden dark:block" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}
