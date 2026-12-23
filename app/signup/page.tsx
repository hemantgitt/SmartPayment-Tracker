import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { SignupForm } from "@/components/signup-form"

export const metadata: Metadata = { title: "Sign up" }

export default function Page() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  )
}
