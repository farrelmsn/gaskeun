"use client"

import * as React from "react"
import { RiCalendarLine } from "react-icons/ri"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface DatePickerProps {
  value?: string
  onChange?: (dateString: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  id?: string
  name?: string
  required?: boolean
  "aria-invalid"?: boolean | "true" | "false"
  minDate?: string
  maxDate?: string
}

const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]

function formatDisplayDate(val?: string): string {
  if (!val) return ""
  const clean = val.includes("T") ? val.split("T")[0] : val
  const parts = clean.split("-").map(Number)
  if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
    const day = parts[2]
    const month = MONTH_NAMES_SHORT[parts[1] - 1] || ""
    const year = parts[0]
    return `${day} ${month} ${year}`
  }
  return val
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pilih tanggal...",
  className,
  disabled = false,
  id,
  name,
  required,
  "aria-invalid": ariaInvalid,
  minDate,
  maxDate,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  const handleSelect = (selectedDate: string) => {
    onChange?.(selectedDate)
    setOpen(false)
  }

  const isInvalid = ariaInvalid === true || ariaInvalid === "true"

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            id={id}
            disabled={disabled}
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal bg-white h-9 px-3 rounded-lg border-input text-xs shadow-xs transition-colors",
              !value && "text-slate-400",
              value && "text-slate-800 font-medium",
              isInvalid && "border-red-500 focus-visible:ring-red-500",
              className
            )}
            aria-invalid={ariaInvalid}
          />
        }
      >
        <RiCalendarLine className="size-4 shrink-0 text-slate-500 mr-2" />
        <span className="truncate">
          {value ? formatDisplayDate(value) : placeholder}
        </span>
        {/* Hidden input for form submission if required or name provided */}
        {name && (
          <input
            type="hidden"
            name={name}
            value={value || ""}
            required={required}
          />
        )}
      </PopoverTrigger>
      <PopoverContent className="p-0 border border-slate-200 shadow-md rounded-xl">
        <Calendar
          selected={value}
          onSelect={handleSelect}
          minDate={minDate}
          maxDate={maxDate}
        />
      </PopoverContent>
    </Popover>
  )
}
