import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

const tones = [
  "bg-primary/15 text-primary",
  "bg-success/15 text-success",
  "bg-warning/15 text-warning",
  "bg-info/15 text-info",
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("")

/** Round initials avatar; the tint is stable per name so a client always looks the same. */
export function ClientAvatar({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  const tone =
    tones[[...name].reduce((h, c) => h + c.charCodeAt(0), 0) % tones.length]
  return (
    <Avatar className={cn("size-11", className)}>
      <AvatarFallback className={cn("text-sm font-semibold", tone)}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
