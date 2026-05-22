import { cn } from "@/lib/utils"

// Displays a small labelled pill — used for status, priority, and risk severity.
type BadgeProps = {
  label: string
  className?: string
}

export function Badge({ label, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
        className
      )}
    >
      {label}
    </span>
  )
}