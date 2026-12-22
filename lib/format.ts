const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

export const formatINR = (n: number) => inr.format(n)

/** Compact INR for chart axes, e.g. ₹2.5L */
export function formatINRCompact(n: number) {
  if (n >= 10000000) return `₹${+(n / 10000000).toFixed(1)}Cr`
  if (n >= 100000) return `₹${+(n / 100000).toFixed(1)}L`
  if (n >= 1000) return `₹${+(n / 1000).toFixed(0)}K`
  return `₹${n}`
}

export function formatDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

const inrPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Exact amount with paise, e.g. ₹1,18,000.50. */
export const formatPaise = (paise: number) => inrPaise.format(paise / 100)
