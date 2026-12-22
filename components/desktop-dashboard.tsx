"use client"

import * as React from "react"
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  BanknoteArrowDownIcon,
  CalendarIcon,
  CarFrontIcon,
  ChevronDownIcon,
  EyeIcon,
  EyeOffIcon,
  PiggyBankIcon,
  PlaneIcon,
  PlusIcon,
  ReceiptTextIcon,
  RadioIcon,
  SendIcon,
  TrendingUpIcon,
  WalletIcon,
  HandCoinsIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"

/* ---------- Dummy data: swap for real numbers later ---------- */
const inr = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2 })

const earning = [26, 80, 41, 65, 53, 46, 76.3, 46, 65, 20, 46, 62].map(
  (v, i) => ({
    month: [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ][i],
    value: v,
  })
)
const PEAK = 6

const goals = [
  {
    name: "Emergency Fund",
    icon: ShieldCheckIcon,
    saved: 72000,
    target: 100000,
  },
  { name: "Europe Vacation", icon: PlaneIcon, saved: 14000, target: 50000 },
  { name: "New Car", icon: CarFrontIcon, saved: 135000, target: 300000 },
]

const tabs = ["Overview", "Transactions", "Budgets", "Reports"]

const chartConfig = {
  value: { label: "Earnings", color: "var(--primary)" },
} satisfies ChartConfig

/* ---------- Small building blocks ---------- */
const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-foreground/5"

function IconBubble({
  icon: Icon,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-muted",
        className
      )}
    >
      <Icon className="size-4" />
    </span>
  )
}

function Delta({
  value,
  label,
  down,
}: {
  value: string
  label: string
  down?: boolean
}) {
  const Icon = down ? ArrowDownRightIcon : ArrowUpRightIcon
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-muted/70 py-1 pr-3 pl-1 text-sm">
      <span
        className={cn(
          "flex size-5 items-center justify-center rounded-full text-white",
          down ? "bg-destructive" : "bg-primary"
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <span
        className={cn(
          "font-medium",
          down ? "text-destructive" : "text-primary"
        )}
      >
        {value}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}

function Pill({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-muted/70 px-4 py-2 text-sm font-medium",
        className
      )}
    >
      {children}
      <ChevronDownIcon className="size-4" />
    </button>
  )
}

function Stat({
  icon,
  label,
  value,
  delta,
  down,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  delta: string
  down?: boolean
}) {
  return (
    <section className={cn(card, "flex flex-col")}>
      <div className="flex items-center gap-3 text-base font-medium">
        <IconBubble icon={icon} />
        {label}
      </div>
      <p className="mt-4 text-3xl font-medium tracking-tight tabular-nums">
        {value}
      </p>
      <div className="mt-4">
        <Delta
          value={delta}
          label={down ? "from last month." : "vs Last Month"}
          down={down}
        />
      </div>
    </section>
  )
}

/* ---------- Page ---------- */
export function DesktopDashboard() {
  const [tab, setTab] = React.useState("Overview")
  const [hidden, setHidden] = React.useState(false)

  return (
    <div className="flex flex-col gap-5 p-4 pb-10 max-md:hidden lg:px-6">
      {/* Title row */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Financial Overview
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time financial insights to help you make informed decisions
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-foreground/5"
        >
          <CalendarIcon className="size-4" /> This Month{" "}
          <ChevronDownIcon className="size-4" />
        </button>
      </div>

      {/* Tabs row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "h-9 rounded-full px-4 text-sm transition-colors",
                tab === t
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-card text-muted-foreground ring-1 ring-foreground/5 hover:text-foreground"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-2 text-sm">
          <RadioIcon className="size-4 text-primary" /> Live Update
        </span>
      </div>

      {/* Main grid */}
      <div className="grid gap-4 @4xl/main:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* LEFT: Total Balance + Earning Overview */}
        <div className="flex flex-col gap-4">
          <section className={cn(card, "relative")}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-base font-medium">
                <IconBubble icon={WalletIcon} />
                Total Balance
              </div>
              <Pill>₹ INR</Pill>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <p className="text-4xl font-medium tracking-tight tabular-nums">
                {hidden ? "₹ ••••••" : inr(128430.5)}
              </p>
              <button
                type="button"
                aria-label={hidden ? "Show balance" : "Hide balance"}
                onClick={() => setHidden((h) => !h)}
                className="flex size-8 items-center justify-center rounded-full bg-muted/70"
              >
                {hidden ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <Delta value="+12.4%" label="vs Last Week" />
              {/* decorative mini bars */}
              <div aria-hidden className="flex items-end gap-1.5">
                {[2, 3, 2, 4, 3, 6, 5, 8, 7, 10].map((h, i) => (
                  <span
                    key={i}
                    className={cn(
                      "w-3.5 rounded-sm",
                      i > 6 ? "bg-primary/70" : "bg-primary/15"
                    )}
                    style={{ height: h * 4 }}
                  />
                ))}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <button
                type="button"
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-zinc-900 text-base text-white dark:bg-white dark:text-zinc-900"
              >
                <BanknoteArrowDownIcon className="size-4" /> Receive Money
              </button>
              <button
                type="button"
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-muted/70 text-base"
              >
                <SendIcon className="size-4" /> Send Money
              </button>
              <button
                type="button"
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-muted/70 text-base"
              >
                <ReceiptTextIcon className="size-4" /> Payment Request
              </button>
            </div>
          </section>

          <section className={cn(card, "flex flex-1 flex-col")}>
            <div className="flex items-start justify-between">
              <h3 className="text-base font-medium">Earning Overview</h3>
              <Pill>This Year</Pill>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <p className="text-4xl font-medium tracking-tight tabular-nums">
                {inr(98643.24)}
              </p>
              <Delta value="+12.4%" label="vs Last Week" />
            </div>
            <ChartContainer
              config={chartConfig}
              className="mt-4 aspect-auto h-60 w-full flex-1"
            >
              <BarChart data={earning} margin={{ left: 0, right: 0, top: 22 }}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={40}
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tickFormatter={(v) => `${v}k`}
                />
                <Bar
                  dataKey="value"
                  isAnimationActive={false}
                  label={({ x, y, width, index }) =>
                    index === PEAK ? (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) - 6}
                        textAnchor="middle"
                        className="fill-primary text-sm"
                      >
                        {earning[PEAK].value}k
                      </text>
                    ) : (
                      <g />
                    )
                  }
                >
                  {earning.map((_, i) => (
                    <Cell
                      key={i}
                      fill="var(--primary)"
                      fillOpacity={i === PEAK ? 0.9 : 0.08}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </section>
        </div>

        {/* RIGHT: stats, net profit, report, goals */}
        <div className="grid grid-cols-2 [grid-template-rows:auto_auto_1fr] gap-4">
          <Stat
            icon={HandCoinsIcon}
            label="Income"
            value={inr(12540)}
            delta="+8.2%"
          />
          <Stat
            icon={ReceiptTextIcon}
            label="Total Expenses"
            value={inr(5000)}
            delta="-5.3%"
            down
          />

          <section className={card}>
            <div className="flex items-center gap-3 text-base font-medium">
              <IconBubble icon={TrendingUpIcon} />
              Net Profit
            </div>
            <p className="mt-4 text-3xl font-medium tracking-tight tabular-nums">
              {inr(7540)}
            </p>
            <div className="mt-4">
              <Delta value="+12.2%" label="vs Last Month" />
            </div>
            <div className="mt-6">
              <div className="grid grid-cols-[48fr_28fr_24fr] gap-0.5 text-center text-sm text-muted-foreground">
                <span>48%</span>
                <span>
                  <span className="rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
                    ₹5,000
                  </span>
                </span>
                <span>24%</span>
              </div>
              <div className="mt-2 grid h-1.5 grid-cols-[48fr_28fr_24fr] gap-0.5">
                <span className="rounded-full bg-zinc-900 dark:bg-white" />
                <span className="rounded-full bg-primary" />
                <span className="rounded-full bg-success" />
              </div>
              <div className="mt-3 flex justify-between text-sm text-muted-foreground">
                {[
                  ["Income", "bg-zinc-900 dark:bg-white"],
                  ["Expenses", "bg-primary"],
                  ["Savings", "bg-success"],
                ].map(([l, c]) => (
                  <span key={l} className="flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", c)} /> {l}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Financial report (gradient) */}
          <section className="relative flex min-h-52 flex-col justify-end overflow-hidden rounded-3xl bg-linear-to-br from-primary via-primary to-violet-700 p-5 text-white">
            <div aria-hidden className="absolute inset-x-6 top-5 h-28">
              {[
                ["left-16 -rotate-6 top-0", "Q4 2025"],
                ["left-32 rotate-3 top-2", "Q3 2025"],
                ["left-48 rotate-6 top-4", "Q2 2025"],
              ].map(([pos, label]) => (
                <div
                  key={label}
                  className={cn(
                    "absolute h-24 w-40 rounded-xl bg-white/20 p-2 text-[10px] backdrop-blur-sm",
                    pos
                  )}
                >
                  {label}
                </div>
              ))}
            </div>
            <h3 className="relative text-lg leading-tight font-medium">
              Financial
              <br />
              Report
            </h3>
            <p className="relative mt-5 text-base">Total Income Overview</p>
            <div className="relative mt-3 grid grid-cols-3 gap-4">
              {[
                ["Salary", 4500],
                ["Freelance", 12500],
                ["Business", 66500],
              ].map(([l, v]) => (
                <div key={l} className="border-l-2 border-white/70 pl-3">
                  <p className="text-sm text-white/80">{l}</p>
                  <p className="text-base font-medium tabular-nums">
                    ₹{Number(v).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Savings goals */}
          <section className="col-span-2 rounded-3xl bg-zinc-900 p-5 text-white dark:bg-zinc-800/80">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-3 text-base font-medium">
                <span className="flex size-9 items-center justify-center rounded-full bg-white text-zinc-900">
                  <PiggyBankIcon className="size-4" />
                </span>
                My Savings Goals
              </h3>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full bg-white py-2 pr-5 pl-2 text-sm font-medium text-zinc-900"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-zinc-900 text-white">
                  <PlusIcon className="size-4" />
                </span>
                Add Goal
              </button>
            </div>
            <ul className="mt-6 flex flex-col gap-3">
              {goals.map(({ name, icon: Icon, saved, target }) => {
                const pct = Math.round((saved / target) * 100)
                return (
                  <li
                    key={name}
                    className="grid grid-cols-[1fr_auto_8rem_auto_auto] items-center gap-4 rounded-2xl bg-white/6 px-4 py-3"
                  >
                    <span className="flex items-center gap-3 text-base">
                      <Icon className="size-4 text-white/80" /> {name}
                    </span>
                    <span className="text-white/80 tabular-nums">{pct}%</span>
                    <span className="h-2 overflow-hidden rounded-full bg-white/15">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span className="text-white/70 tabular-nums">
                      ₹{saved.toLocaleString("en-IN")} /{" "}
                      <span className="text-white">
                        ₹{target.toLocaleString("en-IN")}
                      </span>
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/10">
                      <ChevronDownIcon className="size-4" />
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
