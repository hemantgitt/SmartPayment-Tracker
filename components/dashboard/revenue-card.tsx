"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { card, Delta } from "@/components/dashboard/shared"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatINR, formatINRCompact } from "@/lib/format"
import { useData } from "@/components/data-provider"
import type { Invoice } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

type Period = "6M" | "1Y"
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

/** Round axis: 4 even steps up to a "nice" maximum (1, 2, 2.5, 5 × 10ⁿ). */
function niceAxis(max: number) {
  if (max <= 0) return { top: 4, ticks: [0, 1, 2, 3, 4].map((t) => t * 1000) }
  const raw = max / 4
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((f) => f * pow).find((s) => s >= raw)!
  return { top: step * 4, ticks: [0, 1, 2, 3, 4].map((t) => t * step) }
}

/** Always-visible "₹0" marker on months with nothing collected. */
function ZeroDot(props: { cx?: number; cy?: number; payload?: Point }) {
  const { cx, cy, payload } = props
  if (cx == null || cy == null || !payload || payload.value !== 0) return <g />
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={3.5}
        className="fill-background stroke-primary"
        strokeWidth={2}
      />
      <text
        x={cx}
        y={cy - 10}
        textAnchor="middle"
        className="fill-muted-foreground text-xs"
      >
        ₹0
      </text>
    </g>
  )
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
  const gradId = React.useId().replace(/:/g, "")
  const { invoices, today } = useData()
  const data = lastMonths(period === "6M" ? 6 : 12, invoices, today)
  const total = data.reduce((t, d) => t + d.value, 0)
  const { top, ticks } = niceAxis(Math.max(...data.map((d) => d.value)))

  // This month vs last month. Nothing to compare (no previous collections) → no badge.
  const cur = data[data.length - 1].value
  const prev = data[data.length - 2]?.value ?? 0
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
          {(["6M", "1Y"] as const).map((p) => (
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
        className="mt-4 aspect-auto h-60 min-h-60 w-full flex-1"
      >
        <AreaChart data={data} margin={{ left: 0, right: 12, top: 24 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={0}
            padding={{ left: 12, right: 12 }}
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
            cursor={{ stroke: "var(--primary)", strokeOpacity: 0.25 }}
            content={<RevenueTooltip />}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2.5}
            fill={`url(#${gradId})`}
            dot={<ZeroDot />}
            activeDot={{
              r: 5,
              strokeWidth: 2,
              stroke: "var(--background)",
              fill: "var(--primary)",
            }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
    </section>
  )
}
