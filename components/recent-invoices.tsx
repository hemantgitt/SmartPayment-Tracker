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
import { getClientName, getRecentInvoices } from "@/lib/mock-data"

export function RecentInvoices() {
  const recentInvoices = getRecentInvoices()
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Invoices</CardTitle>
        <CardDescription>
          Your latest {recentInvoices.length} invoices
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Phones: tappable cards */}
        <ul className="flex flex-col gap-2 md:hidden">
          {recentInvoices.map((inv) => (
            <li key={inv.id}>
              <Link
                href={`/dashboard/invoices/${inv.id}`}
                className="flex min-h-14 items-center justify-between gap-3 rounded-lg border p-3 active:bg-muted"
              >
                <div className="min-w-0">
                  <p className="font-medium tabular-nums">{inv.id}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {getClientName(inv.clientId)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-medium tabular-nums">
                    {formatINR(inv.amount)}
                  </span>
                  <InvoiceStatusBadge status={inv.status} />
                </div>
              </Link>
            </li>
          ))}
          {recentInvoices.length === 0 && (
            <li className="py-8 text-center text-muted-foreground">
              No invoices sent yet.
            </li>
          )}
        </ul>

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
