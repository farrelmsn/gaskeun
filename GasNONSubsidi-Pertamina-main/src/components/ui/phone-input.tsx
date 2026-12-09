"use client"

import * as React from "react"
import * as BasePhoneInput from "react-phone-number-input"
import flags from "react-phone-number-input/flags"
import { RiGlobalLine } from "react-icons/ri"
import { ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

type PhoneInputProps = Omit<
  React.ComponentProps<"input">,
  "onChange" | "value" | "ref"
> &
  Omit<
    BasePhoneInput.Props<typeof BasePhoneInput.default>,
    "onChange"
  > & {
    onChange?: (value: string) => void
    value?: string
  }

function normalizeToE164(val?: string, defaultCountry = "ID") {
  if (!val) return undefined
  const cleaned = val.trim()
  if (!cleaned) return undefined
  if (cleaned.startsWith("+")) return cleaned
  // shortcut: format nomor lokal 08xx jadi +628xx jika belum E.164
  if (defaultCountry === "ID" && cleaned.startsWith("0")) {
    return `+62${cleaned.replace(/^0+/, "")}`
  }
  return cleaned
}

function PhoneInput({
  className,
  onChange,
  value,
  defaultCountry = "ID",
  ...props
}: PhoneInputProps) {
  const normalizedValue = React.useMemo(
    () => normalizeToE164(value, defaultCountry as string),
    [value, defaultCountry]
  )

  return (
    <BasePhoneInput.default
      className={cn(
        "flex w-full items-center",
        props["aria-invalid"] &&
          "[&_button]:border-destructive [&_button]:ring-destructive/50",
        className
      )}
      defaultCountry={defaultCountry}
      flagComponent={FlagComponent}
      countrySelectComponent={CountrySelect}
      inputComponent={InputComponent}
      smartCaret={false}
      value={normalizedValue}
      onChange={(val) => onChange?.((val as string) || "")}
      {...props}
    />
  )
}

function InputComponent({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <Input
      className={cn(
        "rounded-s-none focus:z-10 -ms-px text-sm",
        className
      )}
      {...props}
    />
  )
}

type CountryEntry = { label: string; value: BasePhoneInput.Country | undefined }

type CountrySelectProps = {
  disabled?: boolean
  value: BasePhoneInput.Country
  options: CountryEntry[]
  onChange: (country: BasePhoneInput.Country) => void
}

function CountrySelect({
  disabled,
  value: selectedCountry,
  options: countryList,
  onChange,
}: CountrySelectProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")

  const filteredCountries = React.useMemo(() => {
    const q = search.toLowerCase()
    return countryList.filter(
      ({ value, label }) => value && label.toLowerCase().includes(q)
    )
  }, [countryList, search])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-s-lg border border-input bg-transparent px-2.5 text-xs font-normal hover:bg-slate-50 focus:z-10 focus:border-ring focus:ring-1 focus:ring-ring outline-none",
          disabled && "opacity-50 pointer-events-none"
        )}
        disabled={disabled}
      >
        <FlagComponent country={selectedCountry} countryName={selectedCountry} />
        <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <div className="p-2 border-b">
          <input
            placeholder="Search country..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs px-2 py-1 outline-none border rounded"
          />
        </div>
        <div className="max-h-56 overflow-y-auto p-1 text-xs">
          {filteredCountries.length === 0 ? (
            <div className="py-2 text-center text-slate-400">No country found.</div>
          ) : (
            filteredCountries.map((item) =>
              item.value ? (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    onChange(item.value!)
                    setOpen(false)
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-slate-100 transition-colors",
                    item.value === selectedCountry && "bg-slate-100 font-medium"
                  )}
                >
                  <FlagComponent country={item.value} countryName={item.label} />
                  <span className="flex-1 truncate">{item.label}</span>
                  <span className="text-slate-400">
                    +{BasePhoneInput.getCountryCallingCode(item.value)}
                  </span>
                </button>
              ) : null
            )
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function FlagComponent({ country, countryName }: BasePhoneInput.FlagProps) {
  const Flag = flags[country]
  return (
    <span className="flex h-3.5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[2px] bg-slate-100">
      {Flag ? (
        <Flag title={countryName} />
      ) : (
        <RiGlobalLine className="h-3.5 w-3.5 text-slate-400" />
      )}
    </span>
  )
}

export { PhoneInput }
