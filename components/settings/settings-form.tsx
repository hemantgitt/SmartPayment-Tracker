"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  Building2Icon,
  CheckCircle2Icon,
  EyeIcon,
  FileTextIcon,
  LandmarkIcon,
  Loader2Icon,
  TriangleAlertIcon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  ResponsiveSheet,
  ResponsiveSheetDescription,
  ResponsiveSheetHeader,
  ResponsiveSheetTitle,
} from "@/components/responsive-sheet"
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
import { cn, initialsOf } from "@/lib/utils"
import { saveSettingsAction } from "@/app/actions/settings"
import { withStateCode } from "@/lib/gstin"
import { useData } from "@/components/data-provider"
import { INDIAN_STATES, type Business, type InvoiceSettings } from "@/lib/types"
import {
  firstTabWithError,
  gstinStatus,
  NOTES_MAX,
  tabHasError,
  validateLogoFile,
  validateSettings,
  type SettingsFormValues,
  type SettingsTab,
} from "@/lib/settings-validation"

const stateItems = INDIAN_STATES.map((s) => ({ value: s.name, label: s.name }))
const gstItems = GST_RATES.map((r) => ({ value: String(r), label: `${r}%` }))

function currentValues(business: Business, settings: InvoiceSettings): SettingsFormValues {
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
    prefix: settings.prefix,
    dueDays: String(settings.dueDays),
    defaultGst: String(settings.defaultGst),
    notes: settings.notes,
  }
}

const FIELD_BY_ID: Record<string, keyof SettingsFormValues> = {
  "s-name": "name",
  "s-gstin": "gstin",
  "s-address": "address",
  "s-acc-name": "accountName",
  "s-bank": "bankName",
  "s-acc-no": "accountNumber",
  "s-ifsc": "ifsc",
  "s-upi": "upiId",
  "s-prefix": "prefix",
}

type Setter = (f: keyof SettingsFormValues, v: string) => void

const NAV: { value: SettingsTab; label: string; hint: string; icon: typeof Building2Icon }[] = [
  { value: "business", label: "Business", hint: "Brand, tax and address", icon: Building2Icon },
  { value: "bank", label: "Bank & UPI", hint: "How clients pay you", icon: LandmarkIcon },
  { value: "invoice", label: "Invoice", hint: "Numbering and defaults", icon: FileTextIcon },
]

export function SettingsForm() {
  const router = useRouter()
  const pathname = usePathname()
  const { business, settings, getNextInvoiceNumber } = useData()
  const [saved, setSaved] = React.useState<SettingsFormValues>(() => currentValues(business, settings))
  const [values, setValues] = React.useState<SettingsFormValues>(saved)
  const [tab, setTab] = React.useState<SettingsTab>("business")
  const [submitted, setSubmitted] = React.useState(false)
  const [touched, setTouched] = React.useState<Set<keyof SettingsFormValues>>(new Set())
  const [saving, setSaving] = React.useState(false)
  const [logoError, setLogoError] = React.useState<string>()
  const [previewOpen, setPreviewOpen] = React.useState(false)
  const [leaveTo, setLeaveTo] = React.useState<string | null>(null)

  // Same source as New Invoice, using the prefix as currently typed.
  const nextNumber = getNextInvoiceNumber(undefined, (values.prefix.trim() || "INV").toUpperCase())

  const dirty = JSON.stringify(values) !== JSON.stringify(saved)

  const errors = validateSettings(values)
  // Errors only show once the user has tried to save; then they update live.
  const err = (f: keyof SettingsFormValues) => (submitted || touched.has(f) ? errors[f] : undefined)
  const set: Setter = (f, v) => setValues((prev) => ({ ...prev, [f]: v }))

  // ---- Unsaved changes: browser close/refresh, and in-app links.
  React.useEffect(() => {
    if (!dirty) return
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ""
    }
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      const a = (e.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null
      if (!a || a.target === "_blank" || a.origin !== window.location.origin) return
      if (a.pathname === window.location.pathname) return
      e.preventDefault()
      e.stopPropagation()
      setLeaveTo(a.pathname + a.search)
    }
    window.addEventListener("beforeunload", beforeUnload)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", beforeUnload)
      document.removeEventListener("click", onClick, true)
    }
  }, [dirty, pathname])

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault()
    if (saving || !dirty) return
    setSubmitted(true)
    const bad = firstTabWithError(errors)
    if (bad) {
      // Jump to the first tab that needs attention (unless the current one has errors too).
      if (!tabHasError(errors, tab)) setTab(bad)
      toast.error("Fix the highlighted fields to save.")
      return
    }

    setSaving(true)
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
    const tid = toast.loading("Saving settings…")
    const res = await saveSettingsAction(clean)
    if (!res.ok) {
      setSaving(false)
      toast.error(res.error, { id: tid })
      return
    }
    setValues(clean) // show the normalised values (uppercase GSTIN etc.)
    setSaved(clean)
    setSubmitted(false)
    setSaving(false)
    toast.success("Settings saved", {
      id: tid,
      description: "Your invoices and previews now use these details.",
    })
  }

  function discard() {
    setValues(saved)
    setSubmitted(false)
    setLogoError(undefined)
  }

  const errorDot = (t: SettingsTab) =>
    submitted && tabHasError(errors, t) ? (
      <span className="size-1.5 rounded-full bg-destructive" aria-label="Has errors" />
    ) : null

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      // Show a field's error as soon as the user leaves it (the form is also validated on save).
      onBlur={(e) => {
        const f = FIELD_BY_ID[(e.target as HTMLElement).id]
        if (f) setTouched((t) => (t.has(f) ? t : new Set(t).add(f)))
      }}
      className="grid items-start gap-5 max-md:pb-28 lg:h-full lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] max-md:[&_[data-slot=select-trigger]]:h-11 max-md:[&_input:not([type=file])]:h-11 max-md:[&_input]:text-base max-md:[&_textarea]:text-base lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[13rem_minmax(0,1fr)_22rem]"
    >
      {/* Desktop: vertical nav with icons */}
      <nav aria-label="Settings sections" className="hidden flex-col gap-1 lg:flex lg:sticky lg:top-20">
        {NAV.map((n) => (
          <button
            key={n.value}
            type="button"
            onClick={() => setTab(n.value)}
            aria-current={tab === n.value ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
              tab === n.value
                ? "bg-primary/10 font-medium text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <n.icon className="size-4 shrink-0" />
            <span className="flex flex-1 flex-col">
              {n.label}
              <span className="text-xs font-normal text-muted-foreground">{n.hint}</span>
            </span>
            {errorDot(n.value)}
          </button>
        ))}
      </nav>

      <Tabs value={tab} onValueChange={(v) => setTab(v as SettingsTab)} className="min-w-0 lg:h-full lg:overflow-y-auto lg:pr-1 lg:pb-24">
        {/* Phones and tablets: scrollable tabs + Preview button */}
        <div className="flex flex-col gap-2 max-lg:mb-4 lg:hidden">
          <TabsList className="grid h-11 w-full grid-cols-3 rounded-full">
            {NAV.map((n) => (
              <TabsTrigger key={n.value} value={n.value} className="rounded-full px-1 text-[13px] sm:text-sm">
                <n.icon className="max-sm:hidden" /> {n.label} {errorDot(n.value)}
              </TabsTrigger>
            ))}
          </TabsList>
          <Button
            type="button"
            variant="outline"
            className="h-11 gap-2 self-end rounded-full px-4"
            onClick={() => setPreviewOpen(true)}
          >
            <EyeIcon /> Preview
          </Button>
        </div>

        <TabsContent value="business" className="flex flex-col gap-5">
          <Section title="Brand" description="Shown at the top of every invoice you send.">
            <FieldGroup>
              <LogoField
                logo={values.logo}
                name={values.name}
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
            </FieldGroup>
          </Section>

          <Section title="Tax and address" description="Decides CGST + SGST or IGST on your invoices.">
            <FieldGroup>
              <div className="grid gap-4 md:grid-cols-2">
                <Field data-invalid={!!err("state")}>
                  <FieldLabel htmlFor="s-state">State</FieldLabel>
                  <Select
                    items={stateItems}
                    value={values.state || null}
                    onValueChange={(v) => {
                      set("state", v ?? "")
                      // The first two GSTIN digits are the state code, so fill them in.
                      set("gstin", withStateCode(values.gstin, v ?? ""))
                    }}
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
                      Clients in {values.state || "this state"} get CGST + SGST; others get IGST.
                    </FieldDescription>
                  )}
                </Field>

                <GstinField
                  value={values.gstin}
                  state={values.state}
                  error={err("gstin")}
                  onChange={(v) => set("gstin", v)}
                />
              </div>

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
          </Section>
        </TabsContent>

        <TabsContent value="bank">
          <Section title="Bank & UPI" description="Where clients should send payment. Printed on invoices.">
            <FieldGroup>
              <div className="grid gap-4 md:grid-cols-2">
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
                <Field data-invalid={!!err("accountNumber")}>
                  <FieldLabel htmlFor="s-acc-no">Account number</FieldLabel>
                  <Input
                    id="s-acc-no"
                    inputMode="numeric"
                    maxLength={18}
                    value={values.accountNumber}
                    onChange={(e) => set("accountNumber", e.target.value.replace(/\D/g, "").slice(0, 18))}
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
                    onChange={(e) => set("ifsc", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11))}
                    aria-invalid={!!err("ifsc")}
                    maxLength={11}
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    className="font-mono uppercase"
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
                  onChange={(e) => set("upiId", e.target.value.replace(/\s/g, ""))}
                  aria-invalid={!!err("upiId")}
                  placeholder="name@okhdfcbank"
                  inputMode="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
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
          </Section>
        </TabsContent>

        <TabsContent value="invoice">
          <Section
            title="Invoice defaults"
            description="Applied when you create a new invoice. You can still change them per invoice."
          >
            <FieldGroup>
              <div className="grid gap-4 md:grid-cols-3">
                <Field data-invalid={!!err("prefix")}>
                  <FieldLabel htmlFor="s-prefix">Number prefix</FieldLabel>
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
                      Next: {nextNumber}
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
                <Field data-invalid={!!err("defaultGst")}>
                  <FieldLabel htmlFor="s-gst">Default GST %</FieldLabel>
                  <Select
                    items={gstItems}
                    value={values.defaultGst}
                    onValueChange={(v) => set("defaultGst", v ?? "")}
                  >
                    <SelectTrigger id="s-gst" className="w-full" aria-invalid={!!err("defaultGst")}>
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
              </div>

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
          </Section>
        </TabsContent>

        <Button
          type="button"
          variant="outline"
          className="mt-4 hidden w-full lg:flex xl:hidden"
          onClick={() => setPreviewOpen(true)}
        >
          <EyeIcon /> Preview invoice header
        </Button>
      </Tabs>

      {/* Wide desktop: live preview beside the form */}
      <aside className="hidden self-start xl:sticky xl:top-20 xl:block">
        <p className="mb-2 text-sm font-medium">Live preview</p>
        <InvoiceHeaderPreview values={values} number={nextNumber} />
      </aside>

      <ResponsiveSheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <ResponsiveSheetHeader>
          <ResponsiveSheetTitle>Invoice preview</ResponsiveSheetTitle>
          <ResponsiveSheetDescription>How your details appear on invoices.</ResponsiveSheetDescription>
        </ResponsiveSheetHeader>
        <div className="px-4 pb-6">
          <InvoiceHeaderPreview values={values} number={nextNumber} />
        </div>
      </ResponsiveSheet>

      {/* Sticky save bar: only while something is changed */}
      {dirty && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="fixed inset-x-0 bottom-(--bottom-nav-height) z-30 border-t bg-background/95 px-4 py-3 backdrop-blur md:bottom-4 md:mx-auto md:w-fit md:max-w-[calc(100vw-2rem)] md:rounded-full md:border md:px-4 md:py-2 md:shadow-lg"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="size-2 rounded-full bg-warning" />
              Unsaved changes
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={discard} disabled={saving} className="max-md:h-11 max-md:rounded-full">
                Discard
              </Button>
              <Button type="submit" disabled={saving} className="min-w-28 max-md:h-11 max-md:rounded-full">
                {saving ? (
                  <>
                    <Loader2Icon className="animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      <AlertDialog open={leaveTo !== null} onOpenChange={(o) => !o && setLeaveTo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes. If you leave now, they will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const to = leaveTo
                setLeaveTo(null)
                if (to) router.push(to)
              }}
            >
              Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card className="max-md:rounded-2xl">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function GstinField({
  value,
  state,
  error,
  onChange,
}: {
  value: string
  state: string
  error: string | undefined
  onChange: (v: string) => void
}) {
  const status = gstinStatus(value, state)
  const bad = status.kind === "invalid-format" || status.kind === "state-mismatch"
  return (
    <Field data-invalid={!!error || bad}>
      <FieldLabel htmlFor="s-gstin">GSTIN</FieldLabel>
      <Input
        id="s-gstin"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        aria-invalid={!!error || bad}
        maxLength={15}
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        className="font-mono uppercase"
        autoComplete="off"
        placeholder="29AAAPJ1234A1Z5"
      />
      {status.kind === "ok" ? (
        <p className="flex items-center gap-1.5 text-xs text-success">
          <CheckCircle2Icon className="size-3.5" /> Valid format, matches {status.state}
        </p>
      ) : status.kind === "invalid-format" ? (
        <FieldError>Not a valid GSTIN format, e.g. 29AAAPJ1234A1Z5.</FieldError>
      ) : status.kind === "state-mismatch" ? (
        <FieldError>
          <TriangleAlertIcon className="mr-1 inline size-3.5" />
          Starts with a different state code: {status.state} is {status.code}.
        </FieldError>
      ) : error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <FieldDescription>
          {status.kind === "typing" ? `${status.length}/15 characters` : "15 characters. First 2 digits = state code."}
        </FieldDescription>
      )}
    </Field>
  )
}

/** The top of an invoice, drawn from the form values as you type. Always light paper. */
function InvoiceHeaderPreview({ values, number }: { values: SettingsFormValues; number: string }) {
  return (
    <div className="invoice-paper overflow-hidden rounded-2xl bg-card text-sm text-foreground shadow-sm ring-1 ring-black/5">
      <div className="h-1.5 bg-primary" />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <LogoBadge logo={values.logo} name={values.name} className="size-12" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">{values.name || "Business name"}</p>
              <p className="text-xs break-words text-muted-foreground">{values.address || "Address"}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">GSTIN {values.gstin || "—"}</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-bold tracking-[0.12em] text-primary uppercase">Tax invoice</p>
            <p className="text-xs tabular-nums">
              {number}
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-muted p-3 text-xs">
          <p className="mb-1 font-medium tracking-wide text-muted-foreground uppercase">Pay to</p>
          <p>{values.accountName || "Account name"}</p>
          <p className="text-muted-foreground">{values.bankName || "Bank"}</p>
          <p className="font-mono text-muted-foreground">
            {values.accountNumber || "Account no."} · {values.ifsc || "IFSC"}
          </p>
          {values.upiId.trim() && <p className="mt-1 font-mono">UPI {values.upiId.trim()}</p>}
        </div>
      </div>
    </div>
  )
}

function LogoBadge({ logo, name, className }: { logo: string; name: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 font-semibold text-primary",
        className
      )}
    >
      {logo ? (
        // Data URL from the file picker, so next/image has nothing to optimise.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="Logo preview" className="size-full object-contain" />
      ) : (
        <span aria-hidden>{initialsOf(name || "?")}</span>
      )}
    </div>
  )
}

function LogoField({
  logo,
  name,
  error,
  onChange,
  onError,
}: {
  logo: string
  name: string
  error: string | undefined
  onChange: (dataUrl: string) => void
  onError: (message: string | undefined) => void
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)

  function readFile(file: File | undefined) {
    if (!file) return
    const problem = validateLogoFile(file)
    onError(problem ?? undefined)
    if (problem) return
    // Shrink to 512px (PNG keeps transparency) so the logo stays small in the database and on every page.
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 512 / Math.max(img.width, img.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      onChange(canvas.toDataURL("image/png"))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      onError("Couldn't read that file. Try another image.")
    }
    img.src = url
  }

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor="s-logo">Logo</FieldLabel>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          readFile(e.dataTransfer.files?.[0])
        }}
        // On phones the whole box is the button: tap to pick or change the logo.
        onClick={(e) => {
          if (window.matchMedia("(min-width: 768px)").matches) return
          if ((e.target as HTMLElement).closest("button")) return
          inputRef.current?.click()
        }}
        className={cn(
          "flex flex-wrap items-center gap-4 rounded-2xl border border-dashed p-4 transition-colors max-md:cursor-pointer max-md:active:bg-muted/50",
          dragging ? "border-primary bg-primary/5" : "border-input"
        )}
      >
        <LogoBadge logo={logo} name={name} className="size-16 text-lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-sm text-muted-foreground max-md:hidden">
            {dragging ? "Drop to upload" : "Drag and drop an image here, or"}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" className="max-md:h-11 max-md:px-4" onClick={() => inputRef.current?.click()}>
              <UploadIcon />
              {logo ? "Change logo" : "Upload logo"}
            </Button>
            {logo && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="max-md:h-11 max-md:px-4"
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
        </div>
        <input
          ref={inputRef}
          id="s-logo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = "" // lets the same file be picked again
            readFile(file)
          }}
        />
      </div>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <FieldDescription>
          {logo ? "" : "Initials are shown until you add a logo. "}PNG, JPG or WebP, up to 1 MB.
        </FieldDescription>
      )}
    </Field>
  )
}
