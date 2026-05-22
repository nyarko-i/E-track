import { cn } from "@/lib/utils"
import { type SelectHTMLAttributes, forwardRef } from "react"
import { RiArrowDownSLine } from "react-icons/ri"

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  error?: string
  hint?: string
  options: { value: string; label: string }[]
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    { label, error, hint, options, placeholder, className, id, ...props },
    ref
  ) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-")

    return (
      <div className="flex flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-[#0f172a]"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          <select
            ref={ref}
            id={inputId}
            className={cn(
              "w-full px-3 py-2 pr-9 text-sm rounded-lg border bg-white appearance-none",
              "text-[#0f172a]",
              "transition-colors duration-150 cursor-pointer",
              "focus:outline-none focus:ring-2 focus:ring-[#1a3560] focus:border-transparent",
              error
                ? "border-red-400 focus:ring-red-400"
                : "border-[#e2e8f0] hover:border-[#94a3b8]",
              className
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <RiArrowDownSLine
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
            size={16}
          />
        </div>
        {hint && !error ? (
          <p className="text-xs text-[#64748b]">{hint}</p>
        ) : null}
        {error ? (
          <p className="text-xs text-red-600">{error}</p>
        ) : null}
      </div>
    )
  }
)

Select.displayName = "Select"