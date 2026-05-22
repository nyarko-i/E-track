import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { ProjectStatus, Priority, RiskSeverity } from "@prisma/client"

// Merges Tailwind classes safely, resolving conflicts correctly.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Returns a human-readable label for each project status value.
export function getStatusLabel(status: ProjectStatus): string {
  const labels: Record<ProjectStatus, string> = {
    ON_TRACK: "On Track",
    AT_RISK: "At Risk",
    DELAYED: "Delayed",
    COMPLETED: "Completed",
    AWAITING_HARDWARE: "Awaiting Hardware",
  }
  return labels[status]
}

// Returns Tailwind classes for status badge styling.
export function getStatusClasses(status: ProjectStatus): string {
  const classes: Record<ProjectStatus, string> = {
    ON_TRACK: "bg-emerald-100 text-emerald-800 border-emerald-200",
    AT_RISK: "bg-amber-100 text-amber-800 border-amber-200",
    DELAYED: "bg-red-100 text-red-800 border-red-200",
    COMPLETED: "bg-slate-100 text-slate-700 border-slate-200",
    AWAITING_HARDWARE: "bg-blue-100 text-blue-800 border-blue-200",
  }
  return classes[status]
}

// Returns a human-readable label for each priority value.
export function getPriorityLabel(priority: Priority): string {
  const labels: Record<Priority, string> = {
    LOW: "Low",
    MEDIUM: "Medium",
    HIGH: "High",
    CRITICAL: "Critical",
  }
  return labels[priority]
}

// Returns Tailwind classes for priority badge styling.
export function getPriorityClasses(priority: Priority): string {
  const classes: Record<Priority, string> = {
    LOW: "bg-slate-100 text-slate-600 border-slate-200",
    MEDIUM: "bg-blue-100 text-blue-700 border-blue-200",
    HIGH: "bg-amber-100 text-amber-800 border-amber-200",
    CRITICAL: "bg-red-100 text-red-800 border-red-200",
  }
  return classes[priority]
}

// Returns Tailwind classes for risk severity badge styling.
export function getRiskSeverityClasses(severity: RiskSeverity): string {
  const classes: Record<RiskSeverity, string> = {
    LOW: "bg-slate-100 text-slate-600 border-slate-200",
    MEDIUM: "bg-amber-100 text-amber-800 border-amber-200",
    HIGH: "bg-orange-100 text-orange-800 border-orange-200",
    CRITICAL: "bg-red-100 text-red-800 border-red-200",
  }
  return classes[severity]
}

// Calculates project status automatically based on milestones, dates, and risks.
// This runs on the server and is the single source of truth for status logic.
export function calculateProjectStatus(
  endDate: Date | null,
  progressPercent: number,
  hasHighRisk: boolean
): ProjectStatus {
  if (progressPercent === 100) return "COMPLETED"

  const now = new Date()

  if (endDate && endDate < now) return "DELAYED"

  if (hasHighRisk) return "AT_RISK"

  if (endDate) {
    const daysUntilEnd = Math.ceil(
      (endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )
    if (daysUntilEnd <= 7 && progressPercent < 80) return "AT_RISK"
  }

  return "ON_TRACK"
}

// Returns the number of days since a given date.
export function daysSince(date: Date): number {
  const now = new Date()
  return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
}

// Formats a date to a readable string — e.g. "22 May 2026".
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

// Truncates a string to a given length and appends ellipsis if needed.
export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + "..."
}