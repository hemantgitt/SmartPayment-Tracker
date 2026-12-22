"use client"

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { cn } from "@/lib/utils"
import { formatINR, formatINRCompact } from "@/lib/format"
import { getMonthlyData } from "@/lib/mock-data"

const chartConfig = {
  invoiced: { label: "Invoiced", color: "var(--chart-2)" },
  collected: { label: "Collected", color: "var(--primary)" },
} satisfies ChartConfig

export function MonthlyChart({ className }: { className?: string }) {
  const monthlyData = getMonthlyData()
  return (
    <Card
      className={cn(
        "@container/card max-md:[--card-spacing:--spacing(3)]",
        className
      )}
    >
      <CardHeader>
        <CardTitle className="max-md:text-sm">Monthly Revenue</CardTitle>
        <CardDescription className="max-md:hidden">
          Invoiced vs collected, Jul – Dec 2026
        </CardDescription>
      </CardHeader>
      <CardContent className="px-1 pt-0 sm:px-6 md:pt-2 @4xl/main:min-h-0 @4xl/main:flex-1">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[100px] w-full md:h-[170px] @4xl/main:h-full @4xl/main:min-h-32"
        >
          <AreaChart data={monthlyData} margin={{ left: 4, right: 16, top: 8 }}>
            <defs>
              <linearGradient id="fillInvoiced" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-invoiced)"
                  stopOpacity={0.4}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-invoiced)"
                  stopOpacity={0.03}
                />
              </linearGradient>
              <linearGradient id="fillCollected" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-collected)"
                  stopOpacity={0.55}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-collected)"
                  stopOpacity={0.05}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={formatINRCompact}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  indicator="dot"
                  formatter={(value, name) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="text-muted-foreground">
                        {chartConfig[name as keyof typeof chartConfig]?.label}
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {formatINR(Number(value))}
                      </span>
                    </div>
                  )}
                />
              }
            />
            <Area
              dataKey="invoiced"
              type="monotone"
              fill="url(#fillInvoiced)"
              stroke="var(--color-invoiced)"
              strokeWidth={2}
            />
            <Area
              dataKey="collected"
              type="monotone"
              fill="url(#fillCollected)"
              stroke="var(--color-collected)"
              strokeWidth={2}
            />
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
