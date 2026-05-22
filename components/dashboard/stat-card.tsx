import { cn } from "@/lib/utils"
import { type IconType } from "react-icons"

type StatCardProps = {
  label: string
  value: number
  icon: IconType
  variant?: "default" | "warning" | "danger" | "success"
}

const variantClasses = {
  default: "bg-white border-[#e2e8f0] text-[#0a1628]",
  warning: "bg-amber-50 border-amber-200 text-amber-700",
  danger: "bg-red-50 border-red-200 text-red-700",
  success: "bg-emerald-50 border-emerald-200 text-emerald-700",
}

const iconVariantClasses = {
  default: "bg-[#e8edf5] text-[#0a1628]",
  warning: "bg-amber-100 text-amber-700",
  danger: "bg-red-100 text-red-700",
  success: "bg-emerald-100 text-emerald-700",
}

export function StatCard({
  label,
  value,
  icon: Icon,
  variant = "default",
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border p-5 flex items-center gap-4",
        variantClasses[variant]
      )}
    >
      <div
        className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
          iconVariantClasses[variant]
        )}
      >
        <Icon size={18} />
      </div>
      <div>
        <p className="text-2xl font-semibold leading-none">{value}</p>
        <p className="text-sm mt-1 opacity-70">{label}</p>
      </div>
    </div>
  )
}