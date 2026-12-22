// Pure invoice maths. No imports, no React, no I/O.
//
// Everything is computed in integer paise (1 rupee = 100 paise) so there is no
// floating-point drift. Quantity and percentages are converted to integers
// (thousandths / basis points) before they are multiplied.
//
// Rounding rules (all "half up" to the nearest paisa):
//   - gross    = quantity × rate
//   - discount = gross × discount %
//   - tax      = (gross − discount) × GST %, rounded once per line
//   - intra-state tax is split in two: CGST = floor(tax / 2), SGST = the rest,
//     so CGST + SGST always equals the line's tax exactly
//   - the invoice total is rounded to the nearest whole rupee; the difference
//     is reported as `roundOffPaise`

export const GST_RATES = [0, 5, 18, 40] as const
export type GstRate = (typeof GST_RATES)[number]

export type LineItemInput = {
  /** Units, may be fractional (e.g. 1.5 hours). Up to 3 decimal places count. */
  quantity: number
  /** Price of one unit, in paise. */
  ratePaise: number
  /** 0–100. Up to 2 decimal places count. */
  discountPercent: number
  gstPercent: number
}

export type LineItemResult = {
  grossPaise: number
  discountPaise: number
  /** gross − discount: the value GST is charged on. */
  taxablePaise: number
  cgstPaise: number
  sgstPaise: number
  igstPaise: number
  /** cgst + sgst + igst */
  taxPaise: number
  /** taxable + tax */
  totalPaise: number
}

export type InvoiceTotals = {
  lines: LineItemResult[]
  /** Sum of gross line amounts, before discount. */
  subtotalPaise: number
  discountPaise: number
  taxablePaise: number
  cgstPaise: number
  sgstPaise: number
  igstPaise: number
  taxPaise: number
  /** Adjustment that brings the total to a whole rupee; may be negative. */
  roundOffPaise: number
  /** Final payable amount; always a multiple of 100. */
  totalPaise: number
}

/** Integer division rounded half up. Both arguments must be non-negative. */
function divRound(numerator: number, denominator: number): number {
  return Math.floor((numerator * 2 + denominator) / (denominator * 2))
}

/** NaN / Infinity / negatives become 0 so bad input can't poison the totals. */
function clean(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function calculateLine(item: LineItemInput, intraState: boolean): LineItemResult {
  const quantityMilli = Math.round(clean(item.quantity) * 1000)
  const ratePaise = Math.round(clean(item.ratePaise))
  const discountBp = Math.round(Math.min(clean(item.discountPercent), 100) * 100)
  const gstBp = Math.round(clean(item.gstPercent) * 100)

  const grossPaise = divRound(quantityMilli * ratePaise, 1000)
  const discountPaise = divRound(grossPaise * discountBp, 10000)
  const taxablePaise = grossPaise - discountPaise
  const taxPaise = divRound(taxablePaise * gstBp, 10000)

  let cgstPaise = 0
  let sgstPaise = 0
  let igstPaise = 0
  if (intraState) {
    cgstPaise = Math.floor(taxPaise / 2)
    sgstPaise = taxPaise - cgstPaise
  } else {
    igstPaise = taxPaise
  }

  return {
    grossPaise,
    discountPaise,
    taxablePaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    taxPaise,
    totalPaise: taxablePaise + taxPaise,
  }
}

/**
 * @param intraState true when the client's state equals the business state
 *                   (CGST + SGST); false for inter-state supply (IGST).
 */
export function calculateInvoice(items: LineItemInput[], intraState: boolean): InvoiceTotals {
  const lines = items.map((item) => calculateLine(item, intraState))
  const sum = (pick: (l: LineItemResult) => number) => lines.reduce((t, l) => t + pick(l), 0)

  const unroundedPaise = sum((l) => l.totalPaise)
  const totalPaise = divRound(unroundedPaise, 100) * 100

  return {
    lines,
    subtotalPaise: sum((l) => l.grossPaise),
    discountPaise: sum((l) => l.discountPaise),
    taxablePaise: sum((l) => l.taxablePaise),
    cgstPaise: sum((l) => l.cgstPaise),
    sgstPaise: sum((l) => l.sgstPaise),
    igstPaise: sum((l) => l.igstPaise),
    taxPaise: sum((l) => l.taxPaise),
    roundOffPaise: totalPaise - unroundedPaise,
    totalPaise,
  }
}

/**
 * Parses rupees typed by a user ("1,250.5") into paise (125050) using string
 * handling, never float multiplication. Returns null for anything that isn't a
 * non-negative amount with at most 2 decimal places.
 */
export function rupeesToPaise(input: string): number | null {
  const s = input.replace(/[,\s₹]/g, "")
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(s)
  if (!m) return null
  const paise = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"))
  return Number.isSafeInteger(paise) ? paise : null
}

export const paiseToRupees = (paise: number) => paise / 100
