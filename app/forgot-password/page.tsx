import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { ForgotPasswordForm } from "@/components/password-reset-forms"

export const metadata: Metadata = { title: "Forgot password" }

export default function Page() {
  return (
    <AuthShell>
      <ForgotPasswordForm />
    </AuthShell>
  )
}
