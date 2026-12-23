"use client"

import * as React from "react"
import { Cake, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const SECTIONS = [
  ["1. Eligibility", "You must be at least 18 years old to create an account and use Paylane."],
  ["2. Your account", "You are responsible for keeping your password secure and for all activity under your account. Provide accurate information and tell us right away if you suspect unauthorised access."],
  ["3. What Paylane does", "Paylane helps you create invoices and share your UPI details with clients. We do not process, hold or transfer your money. Payments go directly between you and your client."],
  ["4. Acceptable use", "Do not use the service for unlawful, fraudulent or misleading activity, and do not attempt to disrupt or gain unauthorised access to the service."],
  ["5. Your data", "You own the invoice and business data you enter. We store it to provide the service and protect it with reasonable security measures. We do not sell your personal data."],
  ["6. Availability & liability", "The service is provided \"as is\". To the extent permitted by law, Paylane is not liable for indirect losses, missed payments or data loss arising from your use of it."],
  ["7. Changes & termination", "We may update these terms or suspend accounts that break them. Continued use after an update means you accept the new terms."],
]

export function TermsDialog({
  open,
  onOpenChange,
  terms,
  adult,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  terms: boolean
  adult: boolean
  onConfirm: (v: { terms: boolean; adult: boolean }) => void
}) {
  const [t, setT] = React.useState(terms)
  const [a, setA] = React.useState(adult)

  // Start from the saved answers each time the dialog opens (state reset while rendering, not in an effect).
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setT(terms)
      setA(adult)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        {/* Header */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-violet-600 via-indigo-600 to-indigo-900 px-6 pt-5 pb-4 text-white">
          <div className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-fuchsia-400/30 blur-2xl" />
          <DialogHeader className="relative gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <ShieldCheck className="size-6" />
            </div>
            <div className="space-y-1.5">
              <DialogTitle className="text-xl font-semibold text-white">Terms &amp; Conditions</DialogTitle>
              <DialogDescription className="text-white/75">
                A quick read before you create your Paylane account.
              </DialogDescription>
            </div>
          </DialogHeader>
        </div>

        {/* Terms */}
        <div className="relative min-h-24 flex-1 basis-0 overflow-hidden">
          <div className="h-full space-y-2.5 overflow-y-auto px-6 py-4">
            {SECTIONS.map(([title, body]) => (
              <section key={title} className="rounded-lg border bg-muted/30 p-3">
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{body}</p>
              </section>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-popover to-transparent" />
        </div>

        {/* Consent */}
        <div className="flex shrink-0 flex-col gap-2 border-t px-6 py-3">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Your consent</p>
          {[
            { id: "consent-adult", checked: a, set: setA, icon: Cake, text: "I confirm that I am 18 years of age or older." },
            { id: "consent-terms", checked: t, set: setT, icon: ShieldCheck, text: "I have read and agree to the Terms & Conditions." },
          ].map(({ id, checked, set, icon: Icon, text }) => (
            <label
              key={id}
              htmlFor={id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                checked ? "border-primary/60 bg-primary/10" : "hover:bg-muted/50"
              }`}
            >
              <Icon className={`size-5 shrink-0 ${checked ? "text-primary" : "text-muted-foreground"}`} />
              <span className="flex-1 text-sm leading-snug">{text}</span>
              <Checkbox id={id} checked={checked} onCheckedChange={(v) => set(v === true)} />
            </label>
          ))}
        </div>

        <DialogFooter className="mx-0 mb-0 shrink-0 px-6 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
          <DialogClose render={<Button variant="outline" className="h-10 w-full sm:w-auto" />}>Cancel</DialogClose>
          <Button
            className="h-10 w-full sm:w-auto sm:min-w-32"
            disabled={!t || !a}
            onClick={() => {
              onConfirm({ terms: t, adult: a })
              onOpenChange(false)
            }}
          >
            Accept &amp; Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
