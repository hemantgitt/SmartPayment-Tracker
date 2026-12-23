"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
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
import {
  ResponsiveSheet,
  ResponsiveSheetDescription,
  ResponsiveSheetFooter,
  ResponsiveSheetHeader,
  ResponsiveSheetTitle,
} from "@/components/responsive-sheet"
import { withStateCode } from "@/lib/gstin"
import {
  normalizePhone,
  validateClient,
  type ClientFormValues,
} from "@/lib/client-validation"
import { INDIAN_STATES, type Client } from "@/lib/types"

const EMPTY: ClientFormValues = { name: "", email: "", phone: "", gstin: "", state: "" }

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = add a new client */
  client: Client | null
  onSubmit: (values: ClientFormValues) => void
  saving?: boolean
}

export function ClientFormSheet({ open, onOpenChange, client, onSubmit, saving }: Props) {
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange}>
        {/* Remounted per client so the form always starts from the right values. */}
        <ClientForm
          key={client?.id ?? "new"}
          client={client}
          onSubmit={onSubmit}
          saving={saving}
          onCancel={() => onOpenChange(false)}
        />
    </ResponsiveSheet>
  )
}

function ClientForm({
  client,
  onSubmit,
  onCancel,
  saving,
}: {
  client: Client | null
  onSubmit: (values: ClientFormValues) => void
  saving?: boolean
  onCancel: () => void
}) {
  const [values, setValues] = React.useState<ClientFormValues>(
    client
      ? { name: client.name, email: client.email, phone: client.phone, gstin: client.gstin, state: client.state }
      : EMPTY
  )
  const [touched, setTouched] = React.useState<Set<keyof ClientFormValues>>(new Set())
  const [submitted, setSubmitted] = React.useState(false)

  const errors = validateClient(values)
  const show = (f: keyof ClientFormValues) =>
    submitted || touched.has(f) ? errors[f] : undefined

  const set = (f: keyof ClientFormValues, v: string) =>
    setValues((prev) => ({ ...prev, [f]: v }))
  const blur = (f: keyof ClientFormValues) =>
    setTouched((prev) => new Set(prev).add(f))

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length > 0) return
    onSubmit({
      name: values.name.trim(),
      email: values.email.trim(),
      phone: normalizePhone(values.phone),
      gstin: values.gstin.trim().toUpperCase(),
      state: values.state,
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveSheetHeader>
        <ResponsiveSheetTitle>{client ? "Edit client" : "Add client"}</ResponsiveSheetTitle>
        <ResponsiveSheetDescription>
          {client
            ? "Update this client's details."
            : "Add a client so you can invoice them."}
        </ResponsiveSheetDescription>
      </ResponsiveSheetHeader>

      <div className="flex-1 overflow-y-auto px-4">
        <FieldGroup>
          <Field data-invalid={!!show("name")}>
            <FieldLabel htmlFor="client-name">Name</FieldLabel>
            <Input
              id="client-name"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              onBlur={() => blur("name")}
              aria-invalid={!!show("name")}
              placeholder="Acme Traders Pvt Ltd"
              autoComplete="off"
            />
            <FieldError>{show("name")}</FieldError>
          </Field>

          <Field data-invalid={!!show("email")}>
            <FieldLabel htmlFor="client-email">Email</FieldLabel>
            <Input
              id="client-email"
              type="email"
              value={values.email}
              onChange={(e) => set("email", e.target.value)}
              onBlur={() => blur("email")}
              aria-invalid={!!show("email")}
              placeholder="accounts@acme.example"
            />
            <FieldError>{show("email")}</FieldError>
          </Field>

          <Field data-invalid={!!show("phone")}>
            <FieldLabel htmlFor="client-phone">Phone</FieldLabel>
            <Input
              id="client-phone"
              type="tel"
              inputMode="tel"
              value={values.phone}
              onChange={(e) => set("phone", normalizePhone(e.target.value).slice(0, 10))}
              maxLength={14}
              onBlur={() => blur("phone")}
              aria-invalid={!!show("phone")}
              placeholder="10-digit mobile, e.g. 9876543210"
            />
            <FieldError>{show("phone")}</FieldError>
            {!show("phone") && (
              <p className="text-xs text-muted-foreground tabular-nums">
                {values.phone.length}/10 digits
              </p>
            )}
          </Field>

          <Field data-invalid={!!show("state")}>
            <FieldLabel htmlFor="client-state">State</FieldLabel>
            <Select
              value={values.state}
              onValueChange={(v) => {
                set("state", v ?? "")
                // Keep an entered GSTIN's state digits in step (an empty one stays empty: it's optional).
                if (values.gstin) set("gstin", withStateCode(values.gstin, v ?? "", false))
                blur("state")
              }}
            >
              <SelectTrigger id="client-state" className="w-full" aria-invalid={!!show("state")}>
                <SelectValue placeholder="Select a state" />
              </SelectTrigger>
              <SelectContent>
                {INDIAN_STATES.map((s) => (
                  <SelectItem key={s.code} value={s.name}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError>{show("state")}</FieldError>
          </Field>

          <Field data-invalid={!!show("gstin")}>
            <FieldLabel htmlFor="client-gstin">GSTIN (optional)</FieldLabel>
            <Input
              id="client-gstin"
              value={values.gstin}
              onChange={(e) => set("gstin", e.target.value.toUpperCase())}
              onBlur={() => blur("gstin")}
              aria-invalid={!!show("gstin")}
              placeholder="27AABCR1234M1Z5"
              maxLength={15}
              className="font-mono"
              autoComplete="off"
            />
            {show("gstin") ? (
              <FieldError>{show("gstin")}</FieldError>
            ) : (
              <FieldDescription>Leave blank for unregistered clients.</FieldDescription>
            )}
          </Field>
        </FieldGroup>
      </div>

      <ResponsiveSheetFooter>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : client ? "Save changes" : "Add client"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </ResponsiveSheetFooter>
    </form>
  )
}
