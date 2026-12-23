"use client"

import * as React from "react"
import { XIcon } from "lucide-react"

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
  const dirty = React.useRef(false)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  // Closing (X, swipe, overlay, Cancel) asks first when something was typed.
  const requestClose = () => {
    if (dirty.current) setConfirmOpen(true)
    else onOpenChange(false)
  }

  return (
    <>
      <ResponsiveSheet open={open} onOpenChange={(o) => (o ? onOpenChange(true) : requestClose())}>
        {/* Remounted per client so the form always starts from the right values. */}
        <ClientForm
          key={client?.id ?? "new"}
          client={client}
          onSubmit={(v) => {
            dirty.current = false
            onSubmit(v)
          }}
          saving={saving}
          onCancel={requestClose}
          onDirtyChange={(d) => (dirty.current = d)}
        />
      </ResponsiveSheet>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this client?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved details. If you close now they will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11"
              onClick={() => {
                dirty.current = false
                setConfirmOpen(false)
                onOpenChange(false)
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/** Height of the on-screen keyboard, so the Save button can sit above it. */
function useKeyboardInset() {
  const [inset, setInset] = React.useState(0)
  React.useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () =>
      setInset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)))
    update()
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
    }
  }, [])
  return inset
}

const field = "max-md:h-11 max-md:text-base"

function ClientForm({
  client,
  onSubmit,
  onCancel,
  onDirtyChange,
  saving,
}: {
  client: Client | null
  onSubmit: (values: ClientFormValues) => void
  saving?: boolean
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}) {
  const [values, setValues] = React.useState<ClientFormValues>(
    client
      ? { name: client.name, email: client.email, phone: client.phone, gstin: client.gstin, state: client.state }
      : EMPTY
  )
  const [touched, setTouched] = React.useState<Set<keyof ClientFormValues>>(new Set())
  const [submitted, setSubmitted] = React.useState(false)
  const [initial] = React.useState(values)
  const keyboard = useKeyboardInset()

  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  React.useEffect(() => {
    onDirtyChange(dirty)
    return () => onDirtyChange(false)
  }, [dirty, onDirtyChange])

  // Keep the focused field visible above the keyboard.
  const reveal = (e: React.FocusEvent<HTMLElement>) => {
    const el = e.currentTarget
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.setTimeout(() => el.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }), 250)
  }

  const errors = validateClient(values)
  const show = (f: keyof ClientFormValues) =>
    submitted || touched.has(f) ? errors[f] : undefined

  const set = (f: keyof ClientFormValues, v: string) =>
    setValues((prev) => ({ ...prev, [f]: v }))
  const blur = (f: keyof ClientFormValues) =>
    setTouched((prev) => new Set(prev).add(f))

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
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
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      style={{ paddingBottom: keyboard }}
    >
      <ResponsiveSheetHeader className="relative max-md:pr-16 max-md:pb-2">
        <ResponsiveSheetTitle>{client ? "Edit client" : "Add client"}</ResponsiveSheetTitle>
        <ResponsiveSheetDescription className="max-md:mt-1">
          {client
            ? "Update this client's details."
            : "Add a client so you can invoice them."}
        </ResponsiveSheetDescription>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close"
          onClick={onCancel}
          className="absolute top-2 right-3 size-11 rounded-full md:hidden"
        >
          <XIcon />
        </Button>
      </ResponsiveSheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 max-md:pt-3 max-md:pb-4">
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
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="next"
              className={field}
              onFocus={reveal}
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
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              className={field}
              onFocus={reveal}
            />
            <FieldError>{show("email")}</FieldError>
          </Field>

          <Field data-invalid={!!show("phone")}>
            <FieldLabel htmlFor="client-phone">Phone</FieldLabel>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r px-3 text-sm font-medium text-muted-foreground max-md:text-base">
                +91
              </span>
              <Input
                id="client-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                enterKeyHint="next"
                value={values.phone}
                onChange={(e) => set("phone", normalizePhone(e.target.value).slice(0, 10))}
                maxLength={14}
                onBlur={() => blur("phone")}
                onFocus={reveal}
                aria-invalid={!!show("phone")}
                placeholder="98765 43210"
                className={`pl-14 tabular-nums ${field}`}
              />
            </div>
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
              <SelectTrigger id="client-state" className="w-full max-md:h-11 max-md:text-base" aria-invalid={!!show("state")}>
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
              onChange={(e) => {
                const g = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "")
                set("gstin", g)
                // The first two digits are the state's code: pick that state for the user.
                const match = INDIAN_STATES.find((st) => st.code === g.slice(0, 2))
                if (g.length >= 2 && match && match.name !== values.state) set("state", match.name)
              }}
              onBlur={() => blur("gstin")}
              aria-invalid={!!show("gstin")}
              placeholder="27AABCR1234M1Z5"
              maxLength={15}
              className={`font-mono uppercase ${field}`}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              onFocus={reveal}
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
        <Button type="submit" disabled={saving} className="max-md:h-12 max-md:rounded-full max-md:text-base">
          {saving ? "Saving…" : client ? "Save changes" : "Add client"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="max-md:hidden">
          Cancel
        </Button>
      </ResponsiveSheetFooter>
    </form>
  )
}
