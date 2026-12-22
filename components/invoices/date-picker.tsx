"use client"

import * as React from "react"
import { CalendarIcon } from "lucide-react"

import { toISODate } from "@/components/invoices/date-range-filter"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatDate } from "@/lib/format"

/** "2026-12-22" -> local Date (no UTC shift). */
function fromISODate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

type Props = {
  id?: string
  /** yyyy-mm-dd, or "" when empty */
  value: string
  onChange: (iso: string) => void
  placeholder?: string
  invalid?: boolean
  /** Dates before this (yyyy-mm-dd) can't be picked. */
  min?: string
}

export function DatePicker({ id, value, onChange, placeholder = "Pick a date", invalid, min }: Props) {
  const [open, setOpen] = React.useState(false)
  const selected = value ? fromISODate(value) : undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-invalid={invalid}
            className="w-full justify-start font-normal aria-invalid:border-destructive"
          />
        }
      >
        <CalendarIcon />
        <span className={value ? "" : "text-muted-foreground"}>
          {value ? formatDate(value) : placeholder}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(d) => {
            if (!d) return
            onChange(toISODate(d))
            setOpen(false)
          }}
          defaultMonth={selected}
          disabled={min ? { before: fromISODate(min) } : undefined}
        />
      </PopoverContent>
    </Popover>
  )
}
