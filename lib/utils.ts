export { cn } from "cn"

/** "Hemant Jha" -> "HJ" (up to two letters). */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("")
