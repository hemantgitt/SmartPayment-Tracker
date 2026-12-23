"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { googleLoginAction, loginAction } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { GoogleIcon } from "@/components/google-icon"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function LoginForm({
  className,
  created,
  defaultEmail,
  features,
  ...props
}: React.ComponentProps<"div"> & {
  features: { google: boolean; passwordReset: boolean }
  /** Just signed up: show a note and start with the email filled in. */
  created?: boolean
  defaultEmail?: string
}) {
  const router = useRouter()
  const [showPassword, setShowPassword] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [redirecting, setRedirecting] = React.useState(false)

  // Warm up the dashboard so it opens instantly after login.
  React.useEffect(() => {
    router.prefetch("/")
  }, [router])
  const [errors, setErrors] = React.useState<{
    email?: string
    password?: string
    form?: string
  }>({})

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const email = String(data.get("email")).trim()
    const password = String(data.get("password"))
    const next: typeof errors = {}
    if (!/^\S+@\S+\.\S+$/.test(email))
      next.email = "Enter a valid email address."
    if (password.length < 8)
      next.password = "Password must be at least 8 characters."
    setErrors(next)
    if (Object.keys(next).length) return
    setPending(true)
    const res = await loginAction({ email, password })
    if (!res.ok) {
      setPending(false)
      return setErrors({ form: res.error })
    }
    // Stay in the loading state until the dashboard replaces this page: no flash back to "Log in".
    setRedirecting(true)
    router.push("/")
    router.refresh()
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <div>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            <div className="flex flex-col gap-1">
              <h1 className="text-3xl font-bold tracking-tight">
                Welcome back
              </h1>
              <p className="text-sm text-balance text-muted-foreground">
                Log in to manage your payments and transactions
              </p>
            </div>
            {created && (
              <p
                role="status"
                className="rounded-lg bg-success/10 px-3 py-2 text-center text-sm text-success"
              >
                Account created. Log in with your new email and password.
              </p>
            )}
            <Field data-invalid={!!errors.email || undefined}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                className="h-11"
                name="email"
                type="email"
                defaultValue={defaultEmail}
                autoFocus={!defaultEmail}
                placeholder="you@business.com"
                autoComplete="email"
                aria-invalid={!!errors.email}
              />
              {errors.email && <FieldError>{errors.email}</FieldError>}
            </Field>
            <Field data-invalid={!!errors.password || undefined}>
              <div className="flex items-center">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                {features.passwordReset && (
                  <Link
                    href="/forgot-password"
                    className="ml-auto text-sm underline-offset-4 hover:underline"
                  >
                    Forgot your password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  autoFocus={!!defaultEmail}
                  className="h-11 pr-10"
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.password && <FieldError>{errors.password}</FieldError>}
            </Field>
            <Field>
              {errors.form && (
                <FieldError role="alert">{errors.form}</FieldError>
              )}
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full text-base"
                disabled={pending}
              >
                {pending ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    {redirecting ? "Opening dashboard…" : "Signing in…"}
                  </span>
                ) : (
                  "Log in"
                )}
              </Button>
            </Field>
            {features.google && (
              <>
                <FieldSeparator>Or continue with</FieldSeparator>
                <Field>
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-11 w-full gap-2 text-base"
                    type="button"
                    disabled={pending}
                    onClick={async () => {
                      const res = await googleLoginAction()
                      if (res && !res.ok) toast.error(res.error)
                    }}
                  >
                    <GoogleIcon className="size-5" />
                    Continue with Google
                  </Button>
                </Field>
              </>
            )}
            <Field>
              <FieldDescription className="text-center">
                Don&apos;t have an account? <Link href="/signup">Sign up</Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </div>
    </div>
  )
}
