import type { Metadata } from "next"

import Link from "next/link"

import { Logo } from "@/components/logo"
import { SignupForm } from "@/components/signup-form"

export const metadata: Metadata = { title: "Sign up" }

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="self-center">
          <Logo textClassName="text-xl" markClassName="size-8" />
        </Link>
        <SignupForm />
      </div>
    </div>
  )
}
