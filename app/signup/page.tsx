import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { authFeatures } from "@/lib/auth-features"
import { SignupForm } from "@/components/signup-form"

export const metadata: Metadata = { title: "Sign up" }

export default function Page() {
  return (
    <AuthShell>
      <SignupForm features={authFeatures()} />
    </AuthShell>
  )
}
