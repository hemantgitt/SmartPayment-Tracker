import type { Metadata } from "next"
import Link from "next/link"

import { Logo } from "@/components/logo"
import { ResetPasswordForm } from "@/components/password-reset-forms"

export const metadata: Metadata = { title: "Reset password", robots: { index: false, follow: false } }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { token } = await searchParams
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 self-center font-medium">
          <Logo textClassName="text-xl" markClassName="size-8" />
        </Link>
        <ResetPasswordForm token={typeof token === "string" ? token : ""} />
      </div>
    </div>
  )
}
