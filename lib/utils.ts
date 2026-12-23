export { cn } from "cn"

/** "Hemant Jha" -> "HJ" (up to two letters). */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("")

/** "rahul SHARMA" -> "Rahul Sharma" (display only; the stored name is untouched). */
export const titleCase = (name: string) =>
  name.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase())
