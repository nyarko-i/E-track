import { cn } from "@/lib/utils"
import { type InputHTMLAttributes, forwardRef } from "react"

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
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
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full px-3 py-2 text-sm rounded-lg border bg-white",
            "text-[#0f172a] placeholder:text-[#94a3b8]",
            "transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-[#1a3560] focus:border-transparent",
            error
              ? "border-red-400 focus:ring-red-400"
              : "border-[#e2e8f0] hover:border-[#94a3b8]",
            className
          )}
          {...props}
        />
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

Input.displayName = "Input"