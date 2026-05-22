import { cn } from "@/lib/utils"
import { type IconType } from "react-icons"

type EmptyStateProps = {
  icon: IconType
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

// Rendered when a list or table has no data to display.
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-16 px-6 text-center",
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-[#f1f5f9] flex items-center justify-center mb-4">
        <Icon size={22} className="text-[#94a3b8]" />
      </div>
      <p className="text-sm font-medium text-[#0f172a] mb-1">{title}</p>
      {description ? (
        <p className="text-sm text-[#64748b] max-w-xs">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}