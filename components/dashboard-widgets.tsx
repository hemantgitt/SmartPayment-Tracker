"use client"

import Link from "next/link"
import { BellRingIcon, CalendarClockIcon, CheckCircle2Icon } from "lucide-react"
import { Label, Pie, PieChart } from "recharts"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatDate, formatINR } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  getClientName,
  getOverdueInvoices,
  getStatusBreakdown,
  getUpcomingInvoices,
} from "@/lib/mock-data"

const compact = "max-md:[--card-spacing:--spacing(3)]"

/** Overdue invoices with a one-tap reminder. The reminder is a demo: nothing is sent yet. */
export function NeedsAttention({ className }: { className?: string }) {
  const overdue = getOverdueInvoices()
  return (
    <Card className={cn(compact, className)}>
      <CardHeader>
        <CardTitle className="max-md:text-sm">Needs attention</CardTitle>
        <CardDescription className="max-md:hidden">
          Overdue invoices to follow up on
        </CardDescription>
      </CardHeader>
      <CardContent className="max-md:-mx-3 @4xl/main:min-h-0 @4xl/main:flex-1 @4xl/main:overflow-y-auto">
        {overdue.length === 0 ? (
          <p className="flex items-center gap-2 py-2 text-sm text-muted-foreground max-md:px-3">
            <CheckCircle2Icon className="size-4 text-success" />
            Nothing overdue. Nice work.
          </p>
        ) : (
          <ul className="divide-y max-md:[&>li:nth-child(n+3)]:hidden">
            {overdue.map((inv) => (
              <li
                key={inv.id}
                className="flex items-center gap-3 py-2.5 max-md:px-3"
              >
                <Link
                  href={`/dashboard/invoices/${inv.id}`}
                  className="flex min-w-0 flex-1 flex-col gap-0.5"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-medium">
                      {getClientName(inv.clientId)}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatINR(inv.amount)}
                    </span>
                  </span>
                  <span className="text-xs font-medium text-destructive">
                    {inv.daysLate} {inv.daysLate === 1 ? "day" : "days"} overdue
                    · {inv.id}
                  </span>
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast.success(
                      `Reminder queued for ${getClientName(inv.clientId)}`,
                      {
                        description:
                          "Demo only: email and WhatsApp sending isn't connected yet.",
                      }
                    )
                  }
                >
                  <BellRingIcon />
                  Remind
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export function UpcomingDue({ className }: { className?: string }) {
  const upcoming = getUpcomingInvoices(3)
  return (
    <Card className={cn(compact, className)}>
      <CardHeader>
        <CardTitle className="max-md:text-sm">Coming up</CardTitle>
        <CardDescription className="max-md:hidden">
          Payments due next
        </CardDescription>
      </CardHeader>
      <CardContent className="max-md:-mx-3 @4xl/main:min-h-0 @4xl/main:flex-1 @4xl/main:overflow-y-auto">
        {upcoming.length === 0 ? (
          <p className="flex items-center gap-2 py-2 text-sm text-muted-foreground max-md:px-3">
            <CalendarClockIcon className="size-4" />
            No payments pending.
          </p>
        ) : (
          <ul className="divide-y">
            {upcoming.map((inv) => (
              <li key={inv.id}>
                <Link
                  href={`/dashboard/invoices/${inv.id}`}
                  className="flex flex-col gap-0.5 py-2.5 active:bg-muted max-md:px-3"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-medium">
                      {getClientName(inv.clientId)}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatINR(inv.amount)}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Due {formatDate(inv.dueDate)} ·{" "}
                    {inv.dueInDays <= 0
                      ? "today"
                      : `in ${inv.dueInDays} ${inv.dueInDays === 1 ? "day" : "days"}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

const statusConfig = {
  paid: { label: "Paid", color: "var(--success)" },
  sent: { label: "Pending", color: "var(--warning)" },
  overdue: { label: "Overdue", color: "var(--destructive)" },
} satisfies ChartConfig

export function StatusBreakdown({ className }: { className?: string }) {
  const data = getStatusBreakdown().map((d) => ({
    ...d,
    fill: `var(--color-${d.status})`,
  }))
  const total = data.reduce((t, d) => t + d.amount, 0)
  return (
    <Card className={cn(compact, className)}>
      <CardHeader>
        <CardTitle className="max-md:text-sm">Where the money is</CardTitle>
        <CardDescription className="max-md:hidden">
          Billed amount by status
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-4">
        <ChartContainer
          config={statusConfig}
          className="aspect-square h-32 shrink-0"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel nameKey="status" />}
            />
            <Pie
              data={data}
              dataKey="amount"
              nameKey="status"
              innerRadius={38}
              outerRadius={58}
              strokeWidth={3}
              isAnimationActive={false}
            >
              <Label
                content={({ viewBox }) =>
                  viewBox && "cx" in viewBox ? (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy ?? 0) - 4}
                        className="fill-foreground text-sm font-semibold"
                      >
                        {data.reduce((t, d) => t + d.count, 0)}
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy ?? 0) + 12}
                        className="fill-muted-foreground text-[10px]"
                      >
                        invoices
                      </tspan>
                    </text>
                  ) : null
                }
              />
            </Pie>
          </PieChart>
        </ChartContainer>
        <ul className="flex min-w-0 flex-1 flex-col gap-2.5 text-sm">
          {data.map((d) => (
            <li
              key={d.status}
              className="flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: d.fill }}
                />
                <span>
                  {d.label}
                  <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                    {total ? Math.round((d.amount / total) * 100) : 0}%
                  </span>
                </span>
              </span>
              <span className="font-medium tabular-nums">
                {formatINR(d.amount)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
