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

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"]
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]

function below100(n: number) {
  return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "")
}
function below1000(n: number) {
  const h = Math.floor(n / 100)
  const r = n % 100
  return [h ? `${ONES[h]} Hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ")
}

/** 118000 paise -> "Rupees One Thousand One Hundred Eighty Only" (Indian crore/lakh system). */
export function amountInWords(paise: number) {
  const total = Math.max(0, Math.round(paise))
  const rupees = Math.floor(total / 100)
  const ps = total % 100
  const parts: string[] = []
  const crore = Math.floor(rupees / 10000000)
  const lakh = Math.floor((rupees % 10000000) / 100000)
  const thousand = Math.floor((rupees % 100000) / 1000)
  const rest = rupees % 1000
  if (crore) parts.push(`${below1000(crore)} Crore`)
  if (lakh) parts.push(`${below100(lakh)} Lakh`)
  if (thousand) parts.push(`${below100(thousand)} Thousand`)
  if (rest) parts.push(below1000(rest))
  let words = `Rupees ${parts.length ? parts.join(" ") : "Zero"}`
  if (ps) words += ` and ${below100(ps)} Paise`
  return `${words} Only`
}
