import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { authFeatures } from "@/lib/auth-features"
import { LoginForm } from "@/components/login-form"

export const metadata: Metadata = { title: "Log in" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { created, email } = await searchParams
  return (
    <AuthShell>
      <LoginForm
        features={authFeatures()}
        created={created === "1"}
        defaultEmail={typeof email === "string" ? email : undefined}
      />
    </AuthShell>
  )
}
