import { cn } from "@/lib/utils"

type ProgressBarProps = {
  value: number
  className?: string
  showLabel?: boolean
}

// Renders a horizontal progress bar. Value should be between 0 and 100.
export function ProgressBar({ value, className, showLabel = false }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value))

  const fillColor =
    clamped === 100
      ? "bg-emerald-500"
      : clamped >= 70
      ? "bg-[#1a3560]"
      : clamped >= 40
      ? "bg-amber-500"
      : "bg-red-500"

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex-1 h-1.5 bg-[#e2e8f0] rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-500", fillColor)}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel ? (
        <span className="text-xs text-[#64748b] w-8 text-right">
          {clamped}%
        </span>
      ) : null}
    </div>
  )
}