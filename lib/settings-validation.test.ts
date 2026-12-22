import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  firstTabWithError,
  tabHasError,
  validateLogoFile,
  validateSettings,
  type SettingsFormValues,
} from "./settings-validation.ts"

const valid: SettingsFormValues = {
  name: "Paylane",
  logo: "",
  gstin: "29AAAPJ1234A1Z5",
  address: "42, 5th Cross, Indiranagar, Bengaluru",
  state: "Karnataka",
  accountName: "Paylane",
  bankName: "HDFC Bank",
  accountNumber: "50200012345678",
  ifsc: "HDFC0000123",
  upiId: "hemantjha@okhdfcbank",
  prefix: "INV",
  dueDays: "15",
  defaultGst: "18",
  notes: "",
}
const check = (over: Partial<SettingsFormValues>) => validateSettings({ ...valid, ...over })

describe("validateSettings", () => {
  it("accepts valid values", () => {
    assert.deepEqual(validateSettings(valid), {})
  })

  it("accepts lowercase GSTIN / IFSC / prefix (they get normalised on save)", () => {
    assert.deepEqual(check({ gstin: "29aaapj1234a1z5", ifsc: "hdfc0000123", prefix: "inv" }), {})
  })

  it("requires business fields", () => {
    const e = check({ name: " ", gstin: "", address: "short", state: "" })
    assert.ok(e.name && e.gstin && e.address && e.state)
  })

  it("rejects a GSTIN whose state code doesn't match the state", () => {
    assert.match(check({ state: "Maharashtra" }).gstin ?? "", /start with 27/)
    assert.equal(check({ state: "Maharashtra", gstin: "27AAAPJ1234A1Z5" }).gstin, undefined)
  })

  it("rejects a malformed GSTIN", () => {
    assert.ok(check({ gstin: "29AAAPJ1234A1Z" }).gstin)
  })

  it("validates account number and IFSC", () => {
    assert.ok(check({ accountNumber: "1234" }).accountNumber)
    assert.ok(check({ accountNumber: "1234 5678 9012" }).accountNumber)
    assert.ok(check({ ifsc: "HDFC1000123" }).ifsc) // 5th character must be 0
    assert.ok(check({ ifsc: "" }).ifsc)
  })

  it("UPI is optional but must be valid when given", () => {
    assert.equal(check({ upiId: "" }).upiId, undefined)
    assert.ok(check({ upiId: "not-a-upi" }).upiId)
    assert.equal(check({ upiId: "name.surname@ybl" }).upiId, undefined)
  })

  it("validates the invoice defaults", () => {
    assert.ok(check({ prefix: "" }).prefix)
    assert.ok(check({ prefix: "A" }).prefix)
    assert.ok(check({ prefix: "TOOLONGPREFIX" }).prefix)
    assert.ok(check({ prefix: "IN-V" }).prefix)
    assert.equal(check({ dueDays: "0" }).dueDays, undefined)
    assert.ok(check({ dueDays: "-1" }).dueDays)
    assert.ok(check({ dueDays: "1.5" }).dueDays)
    assert.ok(check({ dueDays: "366" }).dueDays)
    assert.ok(check({ defaultGst: "12" }).defaultGst)
    assert.ok(check({ notes: "x".repeat(501) }).notes)
  })
})

describe("tab helpers", () => {
  it("finds the first tab with an error", () => {
    assert.equal(firstTabWithError({}), null)
    assert.equal(firstTabWithError(check({ ifsc: "bad", prefix: "" })), "bank")
    assert.equal(firstTabWithError(check({ name: "", ifsc: "bad" })), "business")
    assert.equal(tabHasError(check({ prefix: "" }), "invoice"), true)
    assert.equal(tabHasError(check({ prefix: "" }), "bank"), false)
  })
})

describe("validateLogoFile", () => {
  it("accepts small PNG/JPG/WebP", () => {
    assert.equal(validateLogoFile({ type: "image/png", size: 5000 }), null)
    assert.equal(validateLogoFile({ type: "image/webp", size: 1024 * 1024 }), null)
  })
  it("rejects other types and big files", () => {
    assert.ok(validateLogoFile({ type: "application/pdf", size: 100 }))
    assert.ok(validateLogoFile({ type: "image/svg+xml", size: 100 }))
    assert.ok(validateLogoFile({ type: "image/png", size: 1024 * 1024 + 1 }))
  })
})

import { gstinStatus } from "./settings-validation.ts"

describe("gstinStatus", () => {
  it("walks from empty to ok", () => {
    assert.equal(gstinStatus("", "Karnataka").kind, "empty")
    assert.equal(gstinStatus("29AAA", "Karnataka").kind, "typing")
    assert.equal(gstinStatus("29AAAPJ1234A1Z", "Karnataka").kind, "typing")
    assert.equal(gstinStatus("29AAAPJ1234A1Z5", "Karnataka").kind, "ok")
  })
  it("flags bad format and a state mismatch", () => {
    assert.equal(gstinStatus("XXAAAPJ1234A1Z5", "Karnataka").kind, "invalid-format")
    assert.equal(gstinStatus("27AAAPJ1234A1Z5", "Karnataka").kind, "state-mismatch")
  })
})
