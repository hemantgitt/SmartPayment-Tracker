"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { googleLoginAction, signupAction } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { validateSignup, type SignupErrors } from "@/lib/auth-validation"

export function SignupForm({ ...props }: React.ComponentProps<typeof Card>) {
  const router = useRouter()
  const [pending, setPending] = React.useState(false)
  const [fields, setFields] = React.useState<SignupErrors>({})
  const [formError, setFormError] = React.useState<string>()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const input = {
      name: String(data.get("name")),
      email: String(data.get("email")),
      password: String(data.get("password")),
      confirm: String(data.get("confirm-password")),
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
    <Card {...props}>
      <CardHeader>
        <CardTitle>Create an account</CardTitle>
        <CardDescription>
          Enter your information below to create your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!fields.name}>
              <FieldLabel htmlFor="name">Full Name</FieldLabel>
              <Input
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
              <Input
                id="password"
                name="password"
                type="password"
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
              <Input
                id="confirm-password"
                name="confirm-password"
                type="password"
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
                <Button type="submit" disabled={pending}>
                  {pending ? "Creating account…" : "Create Account"}
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  disabled={pending}
                  onClick={async () => {
                    const res = await googleLoginAction()
                    if (res && !res.ok) toast.error(res.error)
                  }}
                >
                  Sign up with Google
                </Button>
                <FieldDescription className="px-6 text-center">
                  Already have an account? <Link href="/login">Sign in</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
