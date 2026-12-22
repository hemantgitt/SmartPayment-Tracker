import { cn } from "@/lib/utils"

/** Paylane mark: violet rounded square, white "P" whose stem runs on into two lane lines. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="64" height="64" rx="16" fill="#6D5BF0" />
      <g fill="#fff">
        <rect x="19" y="11" width="9" height="30" />
        <rect x="19" y="36" width="3.6" height="18" rx="0.8" />
        <rect x="24.4" y="36" width="3.6" height="18" rx="0.8" />
      </g>
      <path
        d="M23.5 15.25H34.5a9 9 0 0 1 0 18H23.5"
        fill="none"
        stroke="#fff"
        strokeWidth="8.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Mark + "Paylane" wordmark. */
export function Logo({
  className,
  markClassName,
  textClassName,
}: {
  className?: string
  markClassName?: string
  textClassName?: string
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={markClassName} />
      <span className={cn("text-lg font-bold tracking-tight", textClassName)}>
        Paylane
      </span>
    </span>
  )
}
