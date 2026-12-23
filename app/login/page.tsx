import type { Metadata } from "next"
import Link from "next/link"

import { Logo } from "@/components/logo"
import { LoginForm } from "@/components/login-form"

export const metadata: Metadata = { title: "Log in" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { created, email } = await searchParams
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link
          href="/"
          className="flex items-center gap-2 self-center font-medium"
        >
          <Logo textClassName="text-xl" markClassName="size-8" />
        </Link>
        <LoginForm
          created={created === "1"}
          defaultEmail={typeof email === "string" ? email : undefined}
        />
      </div>
    </div>
  )
}
