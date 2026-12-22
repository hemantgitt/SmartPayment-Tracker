"use client"

import Link from "next/link"

import { InvoiceStatusBadge } from "@/components/invoice-status-badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatINR } from "@/lib/format"
import { cn } from "@/lib/utils"
import { getClientName, getRecentInvoices } from "@/lib/mock-data"

export function RecentInvoices({ className }: { className?: string }) {
  const recentInvoices = getRecentInvoices()
  return (
    <Card
      className={cn(
        "max-md:gap-1 max-md:[--card-spacing:--spacing(3)]",
        className
      )}
    >
      <CardHeader>
        <CardTitle className="max-md:text-sm">Recent Invoices</CardTitle>
        <CardDescription className="max-md:hidden">
          Your latest {recentInvoices.length} invoices
        </CardDescription>
      </CardHeader>
      <CardContent className="md:max-h-56 md:overflow-y-auto @4xl/main:max-h-none @4xl/main:min-h-0 @4xl/main:flex-1">
        {/* Phones: 5 compact rows */}
        <ul className="-mx-3 divide-y md:hidden">
          {recentInvoices.slice(0, 2).map((inv) => (
            <li key={inv.id}>
              <Link
                href={`/dashboard/invoices/${inv.id}`}
                className="flex flex-col gap-1 px-3 py-2.5 active:bg-muted"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-medium">
                    {getClientName(inv.clientId)}
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatINR(inv.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  <span className="truncate tabular-nums">
                    {inv.id} · {formatDate(inv.issueDate)}
                  </span>
                  <InvoiceStatusBadge status={inv.status} />
                </div>
              </Link>
            </li>
          ))}
          {recentInvoices.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">
              No invoices sent yet.
            </li>
          )}
        </ul>
        <Link
          href="/dashboard/invoices"
          className="-mb-1 block pt-2 text-center text-sm font-medium text-primary md:hidden"
        >
          View all invoices
        </Link>

        <div className="max-md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead className="hidden sm:table-cell">Client</TableHead>
                <TableHead className="hidden xl:table-cell">Issued</TableHead>
                <TableHead className="hidden xl:table-cell">Due</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentInvoices.map((inv) => {
                return (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/dashboard/invoices/${inv.id}`}
                        className="hover:underline"
                      >
                        {inv.id}
                      </Link>
                      <span className="block text-xs font-normal text-muted-foreground sm:hidden">
                        {getClientName(inv.clientId)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {getClientName(inv.clientId)}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      {formatDate(inv.issueDate)}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      {formatDate(inv.dueDate)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatINR(inv.amount)}
                    </TableCell>
                    <TableCell>
                      <InvoiceStatusBadge status={inv.status} />
                    </TableCell>
                  </TableRow>
                )
              })}
              {recentInvoices.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No invoices sent yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
