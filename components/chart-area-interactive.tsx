"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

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
import { formatINR, formatINRCompact } from "@/lib/format"
import { getMonthlyData } from "@/lib/mock-data"

const chartConfig = {
  invoiced: { label: "Invoiced", color: "var(--chart-2)" },
  collected: { label: "Collected", color: "var(--primary)" },
} satisfies ChartConfig

export function MonthlyChart() {
  const monthlyData = getMonthlyData()
  return (
    <Card className="@container/card max-md:[--card-spacing:--spacing(3)]">
      <CardHeader>
        <CardTitle className="max-md:text-sm">Monthly Revenue</CardTitle>
        <CardDescription className="max-md:hidden">Invoiced vs collected, Jul – Dec 2026</CardDescription>
      </CardHeader>
      <CardContent className="px-1 pt-0 sm:px-6 md:pt-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[150px] w-full md:h-[260px]"
        >
          <BarChart data={monthlyData} barGap={4}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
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
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="invoiced" fill="var(--color-invoiced)" radius={4} />
            <Bar dataKey="collected" fill="var(--color-collected)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
