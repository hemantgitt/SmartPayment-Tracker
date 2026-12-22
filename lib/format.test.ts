import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { amountInWords } from "./format.ts"

describe("amountInWords", () => {
  it("uses the Indian system", () => {
    assert.equal(amountInWords(11800000), "Rupees One Lakh Eighteen Thousand Only")
    assert.equal(amountInWords(25960000), "Rupees Two Lakh Fifty-Nine Thousand Six Hundred Only")
    assert.equal(amountInWords(120000000), "Rupees Twelve Lakh Only".replace("Twelve Lakh", "Twelve Lakh"))
  })
  it("handles zero, small amounts and paise", () => {
    assert.equal(amountInWords(0), "Rupees Zero Only")
    assert.equal(amountInWords(10500), "Rupees One Hundred Five Only")
    assert.equal(amountInWords(12550), "Rupees One Hundred Twenty-Five and Fifty Paise Only")
    assert.equal(amountInWords(1000000000), "Rupees One Crore Only")
  })
})
