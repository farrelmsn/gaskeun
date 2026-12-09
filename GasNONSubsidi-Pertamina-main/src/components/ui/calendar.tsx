"use client"

import * as React from "react"
import { RiArrowLeftSLine, RiArrowRightSLine } from "react-icons/ri"
import { cn } from "@/lib/utils"

export interface CalendarProps {
  selected?: string | Date
  onSelect?: (dateString: string) => void
  minDate?: string
  maxDate?: string
  className?: string
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
]

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]

function parseDateInput(val?: string | Date): Date | null {
  if (!val) return null
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val
  if (typeof val === "string") {
    // YYYY-MM-DD or ISO timestamp
    const clean = val.includes("T") ? val.split("T")[0] : val
    const parts = clean.split("-").map(Number)
    if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
      return new Date(parts[0], parts[1] - 1, parts[2])
    }
    const d = new Date(val)
    return isNaN(d.getTime()) ? null : d
  }
  return null
}

function formatDateString(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function Calendar({
  selected,
  onSelect,
  minDate,
  maxDate,
  className,
}: CalendarProps) {
  const selectedDate = React.useMemo(() => parseDateInput(selected), [selected])
  const today = React.useMemo(() => new Date(), [])

  const [viewDate, setViewDate] = React.useState<Date>(() => {
    return selectedDate ? new Date(selectedDate) : new Date()
  })

  // Keep viewDate in sync when selected changes externally
  React.useEffect(() => {
    if (selectedDate) {
      setViewDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1))
    }
  }, [selectedDate])

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const handlePrevMonth = () => {
    setViewDate(new Date(year, month - 1, 1))
  }

  const handleNextMonth = () => {
    setViewDate(new Date(year, month + 1, 1))
  }

  const handleSelectDay = (day: number) => {
    const chosen = new Date(year, month, day)
    const formatted = formatDateString(chosen)
    onSelect?.(formatted)
  }

  const handleToday = () => {
    const formatted = formatDateString(today)
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))
    onSelect?.(formatted)
  }

  // Days calculation
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  const calendarCells = []

  // Trailing days of previous month
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    calendarCells.push({
      day: daysInPrevMonth - i,
      currentMonth: false,
      dateStr: formatDateString(new Date(year, month - 1, daysInPrevMonth - i)),
    })
  }

  // Days of current month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarCells.push({
      day: i,
      currentMonth: true,
      dateStr: formatDateString(new Date(year, month, i)),
    })
  }

  // Leading days of next month to fill grid
  const totalCells = Math.ceil(calendarCells.length / 7) * 7
  const nextMonthDays = totalCells - calendarCells.length
  for (let i = 1; i <= nextMonthDays; i++) {
    calendarCells.push({
      day: i,
      currentMonth: false,
      dateStr: formatDateString(new Date(year, month + 1, i)),
    })
  }

  const todayStr = formatDateString(today)
  const selectedStr = selectedDate ? formatDateString(selectedDate) : ""

  return (
    <div className={cn("p-2 select-none w-[272px]", className)}>
      {/* Month & Navigation Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="size-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 transition"
          aria-label="Bulan Sebelumnya"
        >
          <RiArrowLeftSLine className="size-4" />
        </button>

        <div className="text-xs font-bold text-slate-800">
          {MONTH_NAMES[month]} {year}
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          className="size-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 transition"
          aria-label="Bulan Berikutnya"
        >
          <RiArrowRightSLine className="size-4" />
        </button>
      </div>

      {/* Day names row */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {DAY_NAMES.map((name) => (
          <div
            key={name}
            className="text-[10px] font-bold text-slate-400 py-0.5 uppercase tracking-wider"
          >
            {name}
          </div>
        ))}
      </div>

      {/* Dates Grid */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {calendarCells.map((cell, idx) => {
          const isSelected = cell.dateStr === selectedStr
          const isToday = cell.dateStr === todayStr
          const isDisabled =
            (minDate && cell.dateStr < minDate) ||
            (maxDate && cell.dateStr > maxDate)

          return (
            <button
              key={idx}
              type="button"
              disabled={isDisabled || !cell.currentMonth}
              onClick={() => cell.currentMonth && handleSelectDay(cell.day)}
              className={cn(
                "size-8 rounded-lg text-xs font-medium flex items-center justify-center transition-colors relative",
                !cell.currentMonth && "text-slate-300 pointer-events-none opacity-40",
                cell.currentMonth && !isSelected && "hover:bg-blue-50 text-slate-700",
                isSelected &&
                  "bg-[#0037B8] text-white font-bold shadow-xs hover:bg-[#002D9C]",
                isToday && !isSelected && "border border-[#0037B8] font-bold text-[#0037B8]",
                isDisabled && "opacity-25 cursor-not-allowed hover:bg-transparent"
              )}
            >
              {cell.day}
            </button>
          )
        })}
      </div>

      {/* Quick Footer Action: Hari Ini */}
      <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
        <button
          type="button"
          onClick={handleToday}
          className="text-[11px] font-bold text-[#0037B8] hover:underline"
        >
          Hari Ini
        </button>
        {selectedStr && (
          <span className="text-[10px] font-mono text-slate-400">
            {selectedStr}
          </span>
        )}
      </div>
    </div>
  )
}
