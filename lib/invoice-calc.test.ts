import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  calculateInvoice,
  calculateLine,
  rupeesToPaise,
  type LineItemInput,
} from "./invoice-calc.ts"

const item = (over: Partial<LineItemInput> = {}): LineItemInput => ({
  quantity: 1,
  ratePaise: 100000, // ₹1,000.00
  discountPercent: 0,
  gstPercent: 18,
  ...over,
})

describe("calculateLine", () => {
  it("computes a simple intra-state line with CGST + SGST", () => {
    const l = calculateLine(item({ quantity: 2 }), true)
    assert.equal(l.grossPaise, 200000)
    assert.equal(l.taxablePaise, 200000)
    assert.equal(l.taxPaise, 36000)
    assert.equal(l.cgstPaise, 18000)
    assert.equal(l.sgstPaise, 18000)
    assert.equal(l.igstPaise, 0)
    assert.equal(l.totalPaise, 236000)
  })

  it("charges IGST only for inter-state supply", () => {
    const l = calculateLine(item({ quantity: 2 }), false)
    assert.equal(l.igstPaise, 36000)
    assert.equal(l.cgstPaise, 0)
    assert.equal(l.sgstPaise, 0)
    assert.equal(l.totalPaise, 236000)
  })

  it("applies the discount before GST", () => {
    const l = calculateLine(item({ discountPercent: 10 }), false)
    assert.equal(l.discountPaise, 10000)
    assert.equal(l.taxablePaise, 90000)
    assert.equal(l.taxPaise, 16200) // 18% of 900.00, not of 1000.00
    assert.equal(l.totalPaise, 106200)
  })

  it("handles 0%, 5%, 18% and 40% GST", () => {
    const tax = (gstPercent: number) => calculateLine(item({ gstPercent }), false).taxPaise
    assert.equal(tax(0), 0)
    assert.equal(tax(5), 5000)
    assert.equal(tax(18), 18000)
    assert.equal(tax(40), 40000)
  })

  it("keeps CGST + SGST equal to the tax when the tax is an odd number of paise", () => {
    // 5% of ₹0.30 = 1.5 paise -> rounds half up to 2; split 1 + 1.
    const odd = calculateLine(item({ ratePaise: 30, gstPercent: 5 }), true)
    assert.equal(odd.taxPaise, 2)
    // 5% of ₹0.10 -> 0.5 paise -> 1 paisa (odd); CGST floors, SGST takes the extra paisa.
    const one = calculateLine(item({ ratePaise: 10, gstPercent: 5 }), true)
    assert.equal(one.taxPaise, 1)
    assert.equal(one.cgstPaise, 0)
    assert.equal(one.sgstPaise, 1)
    assert.equal(one.cgstPaise + one.sgstPaise, one.taxPaise)
  })

  it("supports fractional quantities without float error", () => {
    // 1.005 × ₹1.00 would be 100.49999… in floating point.
    const l = calculateLine(item({ quantity: 1.005, ratePaise: 100, gstPercent: 0 }), false)
    assert.equal(l.grossPaise, 101)
    assert.equal(calculateLine(item({ quantity: 2.5, ratePaise: 33333, gstPercent: 0 }), false).grossPaise, 83333) // 83332.5 -> up
  })

  it("supports fractional discount percentages", () => {
    const l = calculateLine(item({ discountPercent: 12.5, gstPercent: 0 }), false)
    assert.equal(l.discountPaise, 12500)
    assert.equal(l.taxablePaise, 87500)
  })

  it("a 100% discount leaves nothing to tax", () => {
    const l = calculateLine(item({ discountPercent: 100 }), true)
    assert.equal(l.taxablePaise, 0)
    assert.equal(l.taxPaise, 0)
    assert.equal(l.totalPaise, 0)
  })

  it("clamps discounts above 100% and ignores NaN / negative input", () => {
    assert.equal(calculateLine(item({ discountPercent: 250 }), false).taxablePaise, 0)
    const bad = calculateLine(item({ quantity: NaN, ratePaise: -5, discountPercent: -1 }), false)
    assert.equal(bad.totalPaise, 0)
  })

  it("always returns integers", () => {
    const l = calculateLine(item({ quantity: 3.333, ratePaise: 12345, discountPercent: 7.77, gstPercent: 18 }), true)
    for (const v of Object.values(l)) assert.ok(Number.isInteger(v), `${v} is not an integer`)
  })
})

describe("calculateInvoice", () => {
  it("returns zeros for an empty invoice", () => {
    const t = calculateInvoice([], true)
    assert.equal(t.totalPaise, 0)
    assert.equal(t.roundOffPaise, 0)
    assert.deepEqual(t.lines, [])
  })

  it("sums lines with mixed GST rates (intra-state)", () => {
    const t = calculateInvoice(
      [
        item({ quantity: 2, ratePaise: 50000, gstPercent: 18 }), // 1000 + 180
        item({ ratePaise: 200000, discountPercent: 10, gstPercent: 5 }), // 1800 + 90
        item({ ratePaise: 10000, gstPercent: 0 }), // 100
      ],
      true
    )
    assert.equal(t.subtotalPaise, 100000 + 200000 + 10000)
    assert.equal(t.discountPaise, 20000)
    assert.equal(t.taxablePaise, 100000 + 180000 + 10000)
    assert.equal(t.cgstPaise, 9000 + 4500)
    assert.equal(t.sgstPaise, 9000 + 4500)
    assert.equal(t.igstPaise, 0)
    assert.equal(t.taxPaise, 27000)
    assert.equal(t.totalPaise, 317000)
    assert.equal(t.roundOffPaise, 0)
  })

  it("puts all tax in IGST for inter-state supply, with the same grand total", () => {
    const items = [item({ quantity: 3, ratePaise: 33300 }), item({ gstPercent: 40 })]
    const intra = calculateInvoice(items, true)
    const inter = calculateInvoice(items, false)
    assert.equal(inter.cgstPaise, 0)
    assert.equal(inter.sgstPaise, 0)
    assert.equal(inter.igstPaise, inter.taxPaise)
    assert.equal(inter.taxPaise, intra.taxPaise)
    assert.equal(inter.totalPaise, intra.totalPaise)
  })

  it("rounds the total to the nearest rupee and reports the round-off", () => {
    // ₹10.30 + 18% (₹1.854 -> 185 paise) = ₹12.15 -> rounds to ₹12.00 (−15 paise)
    const down = calculateInvoice([item({ ratePaise: 1030 })], false)
    assert.equal(down.taxPaise, 185)
    assert.equal(down.roundOffPaise, -15)
    assert.equal(down.totalPaise, 1200)
    // ₹10.60 + 18% (₹1.908 -> 191 paise) = ₹12.51 -> rounds to ₹13.00 (+49 paise)
    const up = calculateInvoice([item({ ratePaise: 1060 })], false)
    assert.equal(up.roundOffPaise, 49)
    assert.equal(up.totalPaise, 1300)
  })

  it("keeps the total equal to taxable + tax + round-off, and a multiple of 100", () => {
    const t = calculateInvoice(
      [
        item({ quantity: 7, ratePaise: 12399, discountPercent: 3.5, gstPercent: 18 }),
        item({ quantity: 1.25, ratePaise: 99999, gstPercent: 5 }),
        item({ quantity: 11, ratePaise: 777, gstPercent: 40, discountPercent: 15 }),
      ],
      true
    )
    assert.equal(t.totalPaise, t.taxablePaise + t.taxPaise + t.roundOffPaise)
    assert.equal(t.totalPaise % 100, 0)
    assert.equal(t.cgstPaise + t.sgstPaise, t.taxPaise)
    assert.ok(Math.abs(t.roundOffPaise) <= 50)
  })

  it("is a pure function: same input, same output, input untouched", () => {
    const items = [item({ quantity: 2 })]
    const snapshot = structuredClone(items)
    assert.deepEqual(calculateInvoice(items, true), calculateInvoice(items, true))
    assert.deepEqual(items, snapshot)
  })

  it("handles large amounts exactly", () => {
    // ₹9,99,99,999.99 × 3 at 18%
    const t = calculateInvoice([item({ quantity: 3, ratePaise: 99999999_99 })], false)
    assert.equal(t.subtotalPaise, 299999999_97)
    assert.equal(t.taxPaise, 53999999_99) // 18% of 2,99,99,99,999.97 = 53,99,99,999.9946 -> .99
  })
})

describe("rupeesToPaise", () => {
  it("parses whole and decimal rupees", () => {
    assert.equal(rupeesToPaise("1000"), 100000)
    assert.equal(rupeesToPaise("1250.5"), 125050)
    assert.equal(rupeesToPaise("0.07"), 7)
    assert.equal(rupeesToPaise("19.99"), 1999) // 19.99 * 100 === 1998.9999999999998 as a float
  })

  it("accepts commas, spaces and the rupee sign", () => {
    assert.equal(rupeesToPaise("₹ 1,25,000.00"), 12500000)
  })

  it("rejects invalid input", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1..2", ".5", "1e3"]) {
      assert.equal(rupeesToPaise(bad), null, bad)
    }
  })
})
