"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { card, Delta } from "@/components/dashboard/shared"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatINR, formatINRCompact } from "@/lib/format"
import { useData } from "@/components/data-provider"
import type { Invoice } from "@/lib/types"
import { cn } from "@/lib/utils"

type Period = "1M" | "6M" | "1Y"
type Point = {
  label: string
  full: string
  value: number
  count: number
}

const chartConfig = {
  value: { label: "Collected", color: "var(--primary)" },
} satisfies ChartConfig

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

/** The last `n` months ending with the month of "today". */
function lastMonths(n: number, invoices: Invoice[], today: string): Point[] {
  const [y, m] = today.split("-").map(Number)
  return Array.from({ length: n }, (_, k) => {
    const d = new Date(y, m - 1 - (n - 1 - k), 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    // Same rules as the rest of the dashboard: drafts aren't billed, collected = paid.
    const inMonth = invoices.filter(
      (i) => i.status !== "draft" && i.issueDate.startsWith(key)
    )
    return {
      label: MONTHS[d.getMonth()],
      full: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      value: inMonth
        .filter((i) => i.status === "paid")
        .reduce((t, i) => t + i.amount, 0),
      count: inMonth.length,
    }
  })
}

/** This month in 6 buckets of 5 days (1–5, 6–10 … 26–end), so a 30-day month is 6 × 5. */
function dayBuckets(invoices: Invoice[], today: string): Point[] {
  const [y, m] = today.split("-").map(Number)
  const key = `${y}-${String(m).padStart(2, "0")}`
  const lastDay = new Date(y, m, 0).getDate()
  const month = new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
  return Array.from({ length: 6 }, (_, k) => {
    const from = k * 5 + 1
    const to = k === 5 ? lastDay : from + 4
    const inRange = invoices.filter((i) => {
      if (i.status === "draft" || !i.issueDate.startsWith(key)) return false
      const day = Number(i.issueDate.slice(8, 10))
      return day >= from && day <= to
    })
    return {
      label: `${from}–${to}`,
      full: `${from}–${to} ${month}`,
      value: inRange.filter((i) => i.status === "paid").reduce((t, i) => t + i.amount, 0),
      count: inRange.length,
    }
  })
}

/** Round axis: 4 even steps up to a "nice" maximum (1, 2, 2.5, 5 × 10ⁿ). */
function niceAxis(max: number) {
  if (max <= 0) return { top: 4, ticks: [0, 1, 2, 3, 4].map((t) => t * 1000) }
  const raw = max / 4
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((f) => f * pow).find((s) => s >= raw)!
  return { top: step * 4, ticks: [0, 1, 2, 3, 4].map((t) => t * step) }
}

function RevenueTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: { payload: Point }[]
}) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="min-w-40 rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md">
      <p className="text-xs text-muted-foreground">{d.full}</p>
      <p className="mt-0.5 text-base font-semibold tabular-nums">
        {formatINR(d.value)}
      </p>
      <p className="text-xs text-muted-foreground tabular-nums">
        {d.count} {d.count === 1 ? "invoice" : "invoices"}
      </p>
    </div>
  )
}

export function RevenueCard({ className }: { className?: string }) {
  const [period, setPeriod] = React.useState<Period>("6M")
  const { invoices, today } = useData()
  const data =
    period === "1M"
      ? dayBuckets(invoices, today)
      : lastMonths(period === "6M" ? 6 : 12, invoices, today)
  const total = data.reduce((t, d) => t + d.value, 0)
  const { top, ticks } = niceAxis(Math.max(...data.map((d) => d.value)))

  // This month vs last month. Nothing to compare (no previous collections) → no badge.
  const months = lastMonths(2, invoices, today)
  const cur = months[1].value
  const prev = months[0].value
  const pct = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null

  return (
    <section className={cn(card, "flex flex-1 flex-col", className)}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-medium">Total revenue</h3>
        <ToggleGroup
          spacing={0}
          value={[period]}
          onValueChange={(v) => v[0] && setPeriod(v[0] as Period)}
          aria-label="Revenue period"
          className="gap-0.5 rounded-full bg-muted p-0.5"
        >
          {(["1M", "6M", "1Y"] as const).map((p) => (
            <ToggleGroupItem
              key={p}
              value={p}
              className="h-7 min-w-10 rounded-full! px-3 text-xs hover:bg-transparent aria-pressed:bg-background aria-pressed:shadow-sm"
            >
              {p}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <p className="text-4xl font-medium tracking-tight tabular-nums">
          {formatINR(total)}
        </p>
        {pct !== null && (
          <Delta
            value={`${pct > 0 ? "+" : ""}${pct}%`}
            label="vs last month"
            down={pct < 0}
          />
        )}
      </div>
      <ChartContainer
        config={chartConfig}
        className="mt-3 aspect-auto h-60 min-h-40 w-full flex-1 xl:h-auto"
      >
        <BarChart data={data} margin={{ left: 0, right: 4, top: 24 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={0}
            tickMargin={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            domain={[0, top]}
            ticks={ticks}
            tickFormatter={formatINRCompact}
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            content={<RevenueTooltip />}
          />
          <Bar
            dataKey="value"
            fill="var(--primary)"
            radius={[8, 8, 0, 0]}
            maxBarSize={period === "1Y" ? 28 : 48}
            minPointSize={4}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
    </section>
  )
}
