"use client"

import Link from "next/link"
import { BellIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatINR } from "@/lib/format"
import { useData } from "@/components/data-provider"
import { cn } from "@/lib/utils"

/** Bell with a red dot (only when something is overdue) and a list of overdue invoices. */
export function NotificationsBell({ className }: { className?: string }) {
  const { getClientName, getOverdueInvoices } = useData()
  const overdue = getOverdueInvoices()
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className={cn("relative", className)}
            aria-label={
              overdue.length
                ? `Notifications, ${overdue.length} overdue`
                : "Notifications"
            }
          />
        }
      >
        <BellIcon />
        {overdue.length > 0 && (
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive ring-2 ring-background" />
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        <div className="border-b px-4 py-3 text-sm font-medium">
          Overdue invoices
        </div>
        {overdue.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            You&apos;re all caught up.
          </p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {overdue.map((inv) => (
              <li key={inv.id}>
                <Link
                  href={`/dashboard/invoices/${inv.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {getClientName(inv.clientId)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {inv.id} · {inv.daysLate}{" "}
                      {inv.daysLate === 1 ? "day" : "days"} late
                    </span>
                  </span>
                  <span className="font-medium text-destructive tabular-nums">
                    {formatINR(inv.amount)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
