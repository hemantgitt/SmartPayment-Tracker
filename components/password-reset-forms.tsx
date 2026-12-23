"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  requestPasswordResetAction,
  resetPasswordAction,
} from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

function Shell({
  title,
  hint,
  children,
}: {
  title: string
  hint: string
  children: React.ReactNode
}) {
  return (
    <FieldGroup>
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-balance text-muted-foreground">{hint}</p>
      </div>
      {children}
      <Link
        href="/login"
        className="text-center text-sm underline-offset-4 hover:underline"
      >
        Back to login
      </Link>
    </FieldGroup>
  )
}

export function ForgotPasswordForm() {
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string>()
  const [sent, setSent] = React.useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get("email"))
    setPending(true)
    setError(undefined)
    const res = await requestPasswordResetAction(email)
    setPending(false)
    if (!res.ok) return setError(res.error)
    setSent(true)
  }

  if (sent)
    return (
      <Shell
        title="Check your email"
        hint="If an account exists for that address, we've sent a link to reset your password. It works for 60 minutes."
      >
        <p className="text-center text-sm text-muted-foreground">
          Didn&apos;t get it? Check spam, or go back and try again.
        </p>
      </Shell>
    )

  return (
    <Shell
      title="Forgot your password?"
      hint="Enter your email and we'll send you a reset link."
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field data-invalid={!!error || undefined}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            className="h-11"
            id="email"
            name="email"
            type="email"
            placeholder="you@business.com"
            autoComplete="email"
            autoFocus
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
        <Button
          type="submit"
          size="lg"
          className="h-11 w-full text-base"
          disabled={pending}
        >
          {pending && <Loader2Icon className="animate-spin" />}
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
    </Shell>
  )
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setPending(true)
    setError(undefined)
    const res = await resetPasswordAction({
      token,
      password: String(data.get("password")),
      confirm: String(data.get("confirm")),
    })
    setPending(false)
    if (!res.ok) return setError(res.error)
    toast.success("Password updated", {
      description: "Log in with your new password.",
    })
    router.push("/login")
  }

  return (
    <Shell title="Choose a new password" hint="Use at least 8 characters.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="password">New password</FieldLabel>
          <Input
            className="h-11"
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            autoFocus
          />
        </Field>
        <Field data-invalid={!!error || undefined}>
          <FieldLabel htmlFor="confirm">Confirm password</FieldLabel>
          <Input
            className="h-11"
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
        <Button
          type="submit"
          size="lg"
          className="h-11 w-full text-base"
          disabled={pending}
        >
          {pending && <Loader2Icon className="animate-spin" />}
          {pending ? "Saving…" : "Update password"}
        </Button>
      </form>
    </Shell>
  )
}
