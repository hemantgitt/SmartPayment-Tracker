import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { withStateCode } from "./gstin.ts"

describe("withStateCode", () => {
  it("starts an empty GSTIN with the state code", () => {
    assert.equal(withStateCode("", "Karnataka"), "29")
  })
  it("leaves an empty optional GSTIN empty", () => {
    assert.equal(withStateCode("", "Karnataka", false), "")
  })
  it("swaps the first two digits when the state changes", () => {
    assert.equal(withStateCode("29AAAPJ1234A1Z5", "Maharashtra"), "27AAAPJ1234A1Z5")
  })
  it("keeps a GSTIN that already matches", () => {
    assert.equal(withStateCode("27AABCR1234M1Z5", "Maharashtra"), "27AABCR1234M1Z5")
  })
  it("does nothing without a known state", () => {
    assert.equal(withStateCode("29AAAPJ1234A1Z5", ""), "29AAAPJ1234A1Z5")
  })
})
