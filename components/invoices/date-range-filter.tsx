"use client"

import { CalendarIcon, XIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"
import { formatDate } from "@/lib/format"

/** Local-time yyyy-mm-dd (avoids the UTC shift that toISOString() causes). */
export function toISODate(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

export function DateRangeFilter({
  value,
  onChange,
}: {
  value: DateRange | undefined
  onChange: (r: DateRange | undefined) => void
}) {
  const isMobile = useIsMobile()
  const label = value?.from
    ? value.to && toISODate(value.to) !== toISODate(value.from)
      ? `${formatDate(toISODate(value.from))} – ${formatDate(toISODate(value.to))}`
      : formatDate(toISODate(value.from))
    : "Issue date"

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className="w-full justify-start font-normal sm:w-auto"
            aria-label="Filter by issue date"
          />
        }
      >
        <CalendarIcon />
        <span className={value?.from ? "" : "text-muted-foreground"}>{label}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          selected={value}
          onSelect={onChange}
          numberOfMonths={isMobile ? 1 : 2}
          defaultMonth={value?.from ?? new Date(2026, 10, 1)}
        />
        {value?.from && (
          <div className="border-t p-2">
            <Button variant="ghost" size="sm" className="w-full" onClick={() => onChange(undefined)}>
              <XIcon />
              Clear dates
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
