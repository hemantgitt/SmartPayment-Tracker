"use client"

import * as React from "react"
import { ImageIcon, Loader2Icon, UploadIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { StickyActions } from "@/components/sticky-actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { GST_RATES } from "@/lib/invoice-calc"
import {
  business,
  INDIAN_STATES,
  invoiceSettings,
  updateBusiness,
  updateInvoiceSettings,
} from "@/lib/mock-data"
import {
  firstTabWithError,
  NOTES_MAX,
  tabHasError,
  validateLogoFile,
  validateSettings,
  type SettingsFormValues,
  type SettingsTab,
} from "@/lib/settings-validation"

const stateItems = INDIAN_STATES.map((s) => ({ value: s.name, label: s.name }))
const gstItems = GST_RATES.map((r) => ({ value: String(r), label: `${r}%` }))

function currentValues(): SettingsFormValues {
  return {
    name: business.name,
    logo: business.logo,
    gstin: business.gstin,
    address: business.address,
    state: business.state,
    accountName: business.bank.accountName,
    bankName: business.bank.bankName,
    accountNumber: business.bank.accountNumber,
    ifsc: business.bank.ifsc,
    upiId: business.upiId,
    prefix: invoiceSettings.prefix,
    dueDays: String(invoiceSettings.dueDays),
    defaultGst: String(invoiceSettings.defaultGst),
    notes: invoiceSettings.notes,
  }
}

export function SettingsForm() {
  const [values, setValues] = React.useState<SettingsFormValues>(currentValues)
  const [tab, setTab] = React.useState<SettingsTab>("business")
  const [submitted, setSubmitted] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [logoError, setLogoError] = React.useState<string>()

  const errors = validateSettings(values)
  // Errors only show once the user has tried to save; then they update live.
  const err = (f: keyof SettingsFormValues) => (submitted ? errors[f] : undefined)
  const set = (f: keyof SettingsFormValues, v: string) => setValues((prev) => ({ ...prev, [f]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setSubmitted(true)
    const bad = firstTabWithError(errors)
    if (bad) {
      // Jump to the first tab that needs attention (unless the current one has errors too).
      if (!tabHasError(errors, tab)) setTab(bad)
      toast.error("Fix the highlighted fields to save.")
      return
    }

    setSaving(true)
    await new Promise((r) => setTimeout(r, 800)) // stand-in for the network call
    const v = values
    const clean = {
      name: v.name.trim(),
      logo: v.logo,
      gstin: v.gstin.trim().toUpperCase(),
      address: v.address.trim(),
      state: v.state,
      accountName: v.accountName.trim(),
      bankName: v.bankName.trim(),
      accountNumber: v.accountNumber.trim(),
      ifsc: v.ifsc.trim().toUpperCase(),
      upiId: v.upiId.trim(),
      prefix: v.prefix.trim().toUpperCase(),
      dueDays: String(Number(v.dueDays)),
      defaultGst: v.defaultGst,
      notes: v.notes.trim(),
    }
    updateBusiness({
      name: clean.name,
      logo: clean.logo,
      gstin: clean.gstin,
      address: clean.address,
      state: clean.state,
      upiId: clean.upiId,
      bank: {
        accountName: clean.accountName,
        bankName: clean.bankName,
        accountNumber: clean.accountNumber,
        ifsc: clean.ifsc,
      },
    })
    updateInvoiceSettings({
      prefix: clean.prefix,
      dueDays: Number(clean.dueDays),
      defaultGst: Number(clean.defaultGst),
      notes: clean.notes,
    })
    setValues(clean) // show the normalised values (uppercase GSTIN etc.)
    setSaving(false)
    toast.success("Settings saved", {
      description: "Your invoices and previews now use these details.",
    })
  }

  const tabBadge = (t: SettingsTab) =>
    submitted && tabHasError(errors, t) ? (
      <span className="size-1.5 rounded-full bg-destructive" aria-label="Has errors" />
    ) : null

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto flex w-full max-w-2xl flex-col gap-4 max-md:pb-20">
      <Tabs value={tab} onValueChange={(v) => setTab(v as SettingsTab)}>
        <TabsList className="max-md:mb-4">
          <TabsTrigger value="business">Business {tabBadge("business")}</TabsTrigger>
          <TabsTrigger value="bank">Bank &amp; UPI {tabBadge("bank")}</TabsTrigger>
          <TabsTrigger value="invoice">Invoice {tabBadge("invoice")}</TabsTrigger>
        </TabsList>

        <TabsContent value="business">
          <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
            <CardHeader className="max-md:px-0">
              <CardTitle>Business</CardTitle>
              <CardDescription>Shown at the top of every invoice you send.</CardDescription>
            </CardHeader>
            <CardContent className="max-md:px-0">
              <FieldGroup>
                <LogoField
                  logo={values.logo}
                  error={logoError}
                  onChange={(logo) => set("logo", logo)}
                  onError={setLogoError}
                />

                <Field data-invalid={!!err("name")}>
                  <FieldLabel htmlFor="s-name">Business name</FieldLabel>
                  <Input
                    id="s-name"
                    value={values.name}
                    onChange={(e) => set("name", e.target.value)}
                    aria-invalid={!!err("name")}
                    autoComplete="organization"
                  />
                  <FieldError>{err("name")}</FieldError>
                </Field>

                <Field data-invalid={!!err("state")}>
                  <FieldLabel htmlFor="s-state">State</FieldLabel>
                  <Select
                    items={stateItems}
                    value={values.state || null}
                    onValueChange={(v) => set("state", v ?? "")}
                  >
                    <SelectTrigger id="s-state" className="w-full" aria-invalid={!!err("state")}>
                      <SelectValue placeholder="Select a state" />
                    </SelectTrigger>
                    <SelectContent>
                      {stateItems.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {err("state") ? (
                    <FieldError>{err("state")}</FieldError>
                  ) : (
                    <FieldDescription>
                      Clients in {values.state || "this state"} get CGST + SGST; clients elsewhere get IGST.
                    </FieldDescription>
                  )}
                </Field>

                <Field data-invalid={!!err("gstin")}>
                  <FieldLabel htmlFor="s-gstin">GSTIN</FieldLabel>
                  <Input
                    id="s-gstin"
                    value={values.gstin}
                    onChange={(e) => set("gstin", e.target.value.toUpperCase())}
                    aria-invalid={!!err("gstin")}
                    maxLength={15}
                    className="font-mono"
                    autoComplete="off"
                  />
                  <FieldError>{err("gstin")}</FieldError>
                </Field>

                <Field data-invalid={!!err("address")}>
                  <FieldLabel htmlFor="s-address">Address</FieldLabel>
                  <Textarea
                    id="s-address"
                    value={values.address}
                    onChange={(e) => set("address", e.target.value)}
                    aria-invalid={!!err("address")}
                    rows={3}
                    autoComplete="street-address"
                  />
                  <FieldError>{err("address")}</FieldError>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bank">
          <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
            <CardHeader className="max-md:px-0">
              <CardTitle>Bank &amp; UPI</CardTitle>
              <CardDescription>Where clients should send payment. Printed on invoices.</CardDescription>
            </CardHeader>
            <CardContent className="max-md:px-0">
              <FieldGroup>
                <Field data-invalid={!!err("accountName")}>
                  <FieldLabel htmlFor="s-acc-name">Account name</FieldLabel>
                  <Input
                    id="s-acc-name"
                    value={values.accountName}
                    onChange={(e) => set("accountName", e.target.value)}
                    aria-invalid={!!err("accountName")}
                    autoComplete="off"
                  />
                  <FieldError>{err("accountName")}</FieldError>
                </Field>

                <Field data-invalid={!!err("bankName")}>
                  <FieldLabel htmlFor="s-bank">Bank name</FieldLabel>
                  <Input
                    id="s-bank"
                    value={values.bankName}
                    onChange={(e) => set("bankName", e.target.value)}
                    aria-invalid={!!err("bankName")}
                    placeholder="HDFC Bank, Indiranagar branch"
                    autoComplete="off"
                  />
                  <FieldError>{err("bankName")}</FieldError>
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field data-invalid={!!err("accountNumber")}>
                    <FieldLabel htmlFor="s-acc-no">Account number</FieldLabel>
                    <Input
                      id="s-acc-no"
                      inputMode="numeric"
                      value={values.accountNumber}
                      onChange={(e) => set("accountNumber", e.target.value)}
                      aria-invalid={!!err("accountNumber")}
                      className="font-mono"
                      autoComplete="off"
                    />
                    <FieldError>{err("accountNumber")}</FieldError>
                  </Field>

                  <Field data-invalid={!!err("ifsc")}>
                    <FieldLabel htmlFor="s-ifsc">IFSC</FieldLabel>
                    <Input
                      id="s-ifsc"
                      value={values.ifsc}
                      onChange={(e) => set("ifsc", e.target.value.toUpperCase())}
                      aria-invalid={!!err("ifsc")}
                      maxLength={11}
                      className="font-mono"
                      autoComplete="off"
                    />
                    <FieldError>{err("ifsc")}</FieldError>
                  </Field>
                </div>

                <Field data-invalid={!!err("upiId")}>
                  <FieldLabel htmlFor="s-upi">UPI ID (optional)</FieldLabel>
                  <Input
                    id="s-upi"
                    value={values.upiId}
                    onChange={(e) => set("upiId", e.target.value)}
                    aria-invalid={!!err("upiId")}
                    placeholder="name@okhdfcbank"
                    className="font-mono"
                    autoComplete="off"
                  />
                  {err("upiId") ? (
                    <FieldError>{err("upiId")}</FieldError>
                  ) : (
                    <FieldDescription>Leave blank to hide UPI on invoices.</FieldDescription>
                  )}
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoice">
          <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
            <CardHeader className="max-md:px-0">
              <CardTitle>Invoice defaults</CardTitle>
              <CardDescription>Applied when you create a new invoice. You can still change them per invoice.</CardDescription>
            </CardHeader>
            <CardContent className="max-md:px-0">
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field data-invalid={!!err("prefix")}>
                    <FieldLabel htmlFor="s-prefix">Invoice number prefix</FieldLabel>
                    <Input
                      id="s-prefix"
                      value={values.prefix}
                      onChange={(e) => set("prefix", e.target.value.toUpperCase())}
                      aria-invalid={!!err("prefix")}
                      maxLength={8}
                      className="font-mono"
                      autoComplete="off"
                    />
                    {err("prefix") ? (
                      <FieldError>{err("prefix")}</FieldError>
                    ) : (
                      <FieldDescription>
                        Next invoice: {(values.prefix.trim() || "INV").toUpperCase()}-{new Date().getFullYear()}-0001
                      </FieldDescription>
                    )}
                  </Field>

                  <Field data-invalid={!!err("dueDays")}>
                    <FieldLabel htmlFor="s-due">Default due days</FieldLabel>
                    <Input
                      id="s-due"
                      inputMode="numeric"
                      value={values.dueDays}
                      onChange={(e) => set("dueDays", e.target.value)}
                      aria-invalid={!!err("dueDays")}
                    />
                    {err("dueDays") ? (
                      <FieldError>{err("dueDays")}</FieldError>
                    ) : (
                      <FieldDescription>Days after the issue date.</FieldDescription>
                    )}
                  </Field>
                </div>

                <Field data-invalid={!!err("defaultGst")}>
                  <FieldLabel htmlFor="s-gst">Default GST %</FieldLabel>
                  <Select
                    items={gstItems}
                    value={values.defaultGst}
                    onValueChange={(v) => set("defaultGst", v ?? "")}
                  >
                    <SelectTrigger id="s-gst" className="w-full sm:w-48" aria-invalid={!!err("defaultGst")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {gstItems.map((g) => (
                        <SelectItem key={g.value} value={g.value}>
                          {g.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError>{err("defaultGst")}</FieldError>
                </Field>

                <Field data-invalid={!!err("notes")}>
                  <FieldLabel htmlFor="s-notes">Default notes</FieldLabel>
                  <Textarea
                    id="s-notes"
                    value={values.notes}
                    onChange={(e) => set("notes", e.target.value)}
                    aria-invalid={!!err("notes")}
                    rows={4}
                    placeholder="Payment terms, late fee policy, thank-you note…"
                  />
                  <div className="flex justify-between gap-2">
                    <FieldError>{err("notes")}</FieldError>
                    <span
                      className={
                        "ml-auto text-xs tabular-nums " +
                        (values.notes.length > NOTES_MAX ? "text-destructive" : "text-muted-foreground")
                      }
                    >
                      {values.notes.length}/{NOTES_MAX}
                    </span>
                  </div>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <StickyActions className="flex justify-end">
        <Button type="submit" disabled={saving} className="min-w-32 max-md:flex-1">
          {saving ? (
            <>
              <Loader2Icon className="animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </StickyActions>
    </form>
  )
}

function LogoField({
  logo,
  error,
  onChange,
  onError,
}: {
  logo: string
  error: string | undefined
  onChange: (dataUrl: string) => void
  onError: (message: string | undefined) => void
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = "" // lets the same file be picked again
    if (!file) return
    const problem = validateLogoFile(file)
    onError(problem ?? undefined)
    if (problem) return
    const reader = new FileReader()
    reader.onload = () => onChange(String(reader.result))
    reader.onerror = () => onError("Couldn't read that file. Try another image.")
    reader.readAsDataURL(file)
  }

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor="s-logo">Logo</FieldLabel>
      <div className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted text-muted-foreground">
          {logo ? (
            // Data URL from the file picker, so next/image has nothing to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="Logo preview" className="size-full object-contain" />
          ) : (
            <ImageIcon className="size-6" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
            <UploadIcon />
            {logo ? "Change logo" : "Upload logo"}
          </Button>
          {logo && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onChange("")
                onError(undefined)
              }}
            >
              <XIcon />
              Remove
            </Button>
          )}
        </div>
        <input
          ref={inputRef}
          id="s-logo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={handleFile}
        />
      </div>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <FieldDescription>PNG, JPG or WebP, up to 1 MB.</FieldDescription>
      )}
    </Field>
  )
}
