"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"

import { googleLoginAction, signupAction } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { GoogleIcon } from "@/components/google-icon"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { TermsDialog } from "@/components/terms-dialog"
import { validateSignup, type SignupErrors } from "@/lib/auth-validation"

function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [show, setShow] = React.useState(false)
  return (
    <div className="relative">
      <Input
        {...props}
        type={show ? "text" : "password"}
        className={`h-11 pr-10 ${props.className ?? ""}`}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function SignupForm({ ...props }: React.ComponentProps<"div">) {
  const router = useRouter()
  const [pending, setPending] = React.useState(false)
  const [fields, setFields] = React.useState<SignupErrors>({})
  const [formError, setFormError] = React.useState<string>()
  const [consent, setConsent] = React.useState({ terms: false, adult: false })
  const [termsOpen, setTermsOpen] = React.useState(false)
  const [filled, setFilled] = React.useState(false)
  const consented = consent.terms && consent.adult

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const input = {
      name: String(data.get("name")),
      email: String(data.get("email")),
      password: String(data.get("password")),
      confirm: String(data.get("confirm-password")),
      terms: consent.terms,
      adult: consent.adult,
    }
    const local = validateSignup(input).errors
    setFormError(undefined)
    setFields(local)
    if (Object.keys(local).length) return
    setPending(true)
    const res = await signupAction(input)
    setPending(false)
    if (!res.ok) {
      setFields(res.fields ?? {})
      setFormError(res.error)
      return
    }
    toast.success("Account created", { description: "Log in with your new email and password." })
    router.push(`/login?created=1&email=${encodeURIComponent(input.email.trim())}`)
  }

  return (
    <div {...props}>
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted-foreground">
          Start accepting payments in minutes
        </p>
      </div>
      <div>
        <form
          onSubmit={handleSubmit}
          noValidate
          onChange={(e) => {
            const d = new FormData(e.currentTarget)
            setFilled(
              ["name", "email", "password", "confirm-password"].every(
                (k) => String(d.get(k) ?? "").trim() !== ""
              )
            )
          }}
        >
          <FieldGroup>
            <Field data-invalid={!!fields.name}>
              <FieldLabel htmlFor="name">Full Name</FieldLabel>
              <Input
                className="h-11"
                id="name"
                name="name"
                type="text"
                placeholder="Your full name"
                autoComplete="name"
                aria-invalid={!!fields.name}
                required
              />
              {fields.name && <FieldError>{fields.name}</FieldError>}
            </Field>
            <Field data-invalid={!!fields.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                className="h-11"
                id="email"
                name="email"
                type="email"
                placeholder="you@business.com"
                autoComplete="email"
                aria-invalid={!!fields.email}
                required
              />
              {fields.email ? (
                <FieldError>{fields.email}</FieldError>
              ) : (
                <FieldDescription>
                  We&apos;ll use this to contact you. We will not share your
                  email with anyone else.
                </FieldDescription>
              )}
            </Field>
            <Field data-invalid={!!fields.password}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <PasswordInput
                                id="password"
                name="password"
                autoComplete="new-password"
                aria-invalid={!!fields.password}
                required
              />
              {fields.password ? (
                <FieldError>{fields.password}</FieldError>
              ) : (
                <FieldDescription>
                  Must be at least 8 characters long.
                </FieldDescription>
              )}
            </Field>
            <Field data-invalid={!!fields.confirm}>
              <FieldLabel htmlFor="confirm-password">
                Confirm Password
              </FieldLabel>
              <PasswordInput
                                id="confirm-password"
                name="confirm-password"
                autoComplete="new-password"
                aria-invalid={!!fields.confirm}
                required
              />
              {fields.confirm ? (
                <FieldError>{fields.confirm}</FieldError>
              ) : (
                <FieldDescription>
                  Please confirm your password.
                </FieldDescription>
              )}
            </Field>
            <FieldGroup>
              <Field>
                {formError && <FieldError role="alert">{formError}</FieldError>}
                <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={pending || !filled || !consented}>
                  {pending ? "Creating account…" : "Create Account"}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 w-full gap-2 text-base"
                  type="button"
                  disabled={pending}
                  onClick={async () => {
                    if (!consented) {
                      setTermsOpen(true)
                      return
                    }
                    const res = await googleLoginAction()
                    if (res && !res.ok) toast.error(res.error)
                  }}
                >
                  <GoogleIcon className="size-5" />
                  Continue with Google
                </Button>
                <FieldDescription className="text-center">
                  Already have an account? <Link href="/login">Sign in</Link>
                </FieldDescription>
                <p className="text-center text-xs text-muted-foreground">
                  {consented ? "✓ " : "By creating an account you agree to our "}
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    Terms &amp; Conditions
                  </button>
                  {consented ? " accepted" : "."}
                </p>
              </Field>
            </FieldGroup>
          </FieldGroup>
        </form>
      </div>
      <TermsDialog
        open={termsOpen}
        onOpenChange={setTermsOpen}
        terms={consent.terms}
        adult={consent.adult}
        onConfirm={setConsent}
      />
    </div>
  )
}
