import Link from "next/link"
import { Lock, ShieldCheck, Zap } from "lucide-react"

import { Logo } from "@/components/logo"

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-violet-700 via-indigo-700 to-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-indigo-400/20 blur-3xl" />
        <Link href="/" className="relative w-fit [&_*]:text-white">
          <Logo textClassName="text-xl" markClassName="size-8" />
        </Link>

        <div className="relative space-y-8">
          <div className="space-y-3">
            <h2 className="text-4xl leading-tight font-bold tracking-tight text-balance">
              Get paid faster.
              <br />
              Manage money smarter.
            </h2>
            <p className="max-w-md text-white/70">
              Accept payments, track every transaction and grow your business
              from one secure dashboard.
            </p>
          </div>

          {/* Mock card */}
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md">
            <p className="text-xs text-white/60">Today&apos;s collection</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">₹1,24,580</p>
            <div className="mt-4 flex items-end gap-1.5">
              {[35, 55, 40, 70, 50, 85, 65, 95].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm bg-gradient-to-t from-white/20 to-white/70"
                  style={{ height: h * 0.5 }}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-emerald-300">▲ 12.4% vs yesterday</p>
          </div>

          <ul className="grid gap-3 text-sm text-white/80">
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-emerald-300" />Bank-grade security</li>
            <li className="flex items-center gap-2"><Zap className="size-4 text-amber-300" />Instant UPI &amp; QR payments</li>
            <li className="flex items-center gap-2"><Lock className="size-4 text-sky-300" />Your data stays encrypted</li>
          </ul>
        </div>

        <p className="relative text-xs text-white/50">© SmartPayment. All rights reserved.</p>
      </aside>

      {/* Form side */}
      <main className="flex flex-col items-center justify-center p-6 md:p-10">
        <Link href="/" className="mb-8 lg:hidden">
          <Logo textClassName="text-xl" markClassName="size-8" />
        </Link>
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  )
}
