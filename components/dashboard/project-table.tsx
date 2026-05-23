/* eslint-disable react-hooks/static-components */
"use client"

import Link from "next/link"
import { useState } from "react"
import {
  RiArrowUpLine,
  RiArrowDownLine,
  RiSearchLine,
  RiFilterLine,
} from "react-icons/ri"
import { Badge } from "@/components/ui/badge"
import { ProgressBar } from "@/components/ui/progress-bar"
import { EmptyState } from "@/components/ui/empty-state"
import {
  getStatusLabel,
  getStatusClasses,
  getPriorityLabel,
  getPriorityClasses,
  formatDate,
  daysSince,
  cn,
} from "@/lib/utils"
import type { ProjectWithOwner } from "@/types"
import type { ProjectStatus, Priority } from "@prisma/client"

type SortField = "name" | "status" | "priority" | "progressPercent" | "updatedAt"
type SortDir = "asc" | "desc"

type ProjectTableProps = {
  projects: ProjectWithOwner[]
}

const PAGE_SIZE = 10

export function ProjectTable({ projects }: ProjectTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "ALL">("ALL")
  const [priorityFilter, setPriorityFilter] = useState<Priority | "ALL">("ALL")
  const [sortField, setSortField] = useState<SortField>("updatedAt")
  const [sortDir, setSortDir] = useState<SortDir>("desc")
  const [page, setPage] = useState(1)

  const resetPage = () => setPage(1)

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortField(field)
      setSortDir("asc")
    }
    resetPage()
  }

  const filtered = projects
    .filter((p) => {
      const q = search.toLowerCase()
      const matchesSearch =
        p.name.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.doNumber.toLowerCase().includes(q) ||
        (p.owner.name ?? "").toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === "ALL" || p.status === statusFilter
      const matchesPriority =
        priorityFilter === "ALL" || p.priority === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    })
    .sort((a, b) => {
      let comparison = 0
      if (sortField === "name") comparison = a.clientName.localeCompare(b.clientName)
      else if (sortField === "status") comparison = a.status.localeCompare(b.status)
      else if (sortField === "priority") comparison = a.priority.localeCompare(b.priority)
      else if (sortField === "progressPercent") comparison = a.progressPercent - b.progressPercent
      else if (sortField === "updatedAt")
        comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
      return sortDir === "asc" ? comparison : -comparison
    })

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <RiArrowUpLine size={13} className="text-[#cbd5e1]" />
    return sortDir === "asc"
      ? <RiArrowUpLine size={13} className="text-[#0a1628]" />
      : <RiArrowDownLine size={13} className="text-[#0a1628]" />
  }

  const statusOptions: { value: ProjectStatus | "ALL"; label: string }[] = [
    { value: "ALL", label: "All Statuses" },
    { value: "ON_TRACK", label: "On Track" },
    { value: "AT_RISK", label: "At Risk" },
    { value: "DELAYED", label: "Delayed" },
    { value: "COMPLETED", label: "Completed" },
    { value: "AWAITING_HARDWARE", label: "Awaiting Hardware" },
  ]

  const priorityOptions: { value: Priority | "ALL"; label: string }[] = [
    { value: "ALL", label: "All Priorities" },
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "CRITICAL", label: "Critical" },
  ]

  return (
    <div className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
      {/* Filters */}
      <div className="px-4 sm:px-5 py-4 border-b border-[#e2e8f0] flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <RiSearchLine
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]"
          />
          <input
            type="text"
            placeholder="Search project, client, DO number..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); resetPage() }}
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#e2e8f0] rounded-lg bg-[#f8fafc] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#1a3560] focus:border-transparent"
          />
        </div>
        <div className="flex items-center gap-2">
          <RiFilterLine size={15} className="text-[#94a3b8] shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as ProjectStatus | "ALL"); resetPage() }}
            className="flex-1 text-sm border border-[#e2e8f0] rounded-lg px-3 py-2 bg-white text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#1a3560] cursor-pointer"
          >
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => { setPriorityFilter(e.target.value as Priority | "ALL"); resetPage() }}
            className="flex-1 text-sm border border-[#e2e8f0] rounded-lg px-3 py-2 bg-white text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#1a3560] cursor-pointer"
          >
            {priorityOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Desktop table — hidden on mobile */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={RiSearchLine}
          title="No projects found"
          description="Try adjusting your search or filters."
        />
      ) : (
        <>
          {/* Desktop */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e2e8f0] bg-[#f8fafc]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                    DO No.
                  </th>
                  <th
                    className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide cursor-pointer hover:text-[#0f172a] select-none"
                    onClick={() => handleSort("name")}
                  >
                    <span className="flex items-center gap-1">
                      Client / Project <SortIcon field="name" />
                    </span>
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                    Owner
                  </th>
                  <th
                    className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide cursor-pointer hover:text-[#0f172a] select-none"
                    onClick={() => handleSort("status")}
                  >
                    <span className="flex items-center gap-1">
                      Status <SortIcon field="status" />
                    </span>
                  </th>
                  <th
                    className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide cursor-pointer hover:text-[#0f172a] select-none w-36"
                    onClick={() => handleSort("progressPercent")}
                  >
                    <span className="flex items-center gap-1">
                      Progress <SortIcon field="progressPercent" />
                    </span>
                  </th>
                  <th
                    className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide cursor-pointer hover:text-[#0f172a] select-none"
                    onClick={() => handleSort("priority")}
                  >
                    <span className="flex items-center gap-1">
                      Priority <SortIcon field="priority" />
                    </span>
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                    Risks
                  </th>
                  <th
                    className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide cursor-pointer hover:text-[#0f172a] select-none"
                    onClick={() => handleSort("updatedAt")}
                  >
                    <span className="flex items-center gap-1">
                      Last Updated <SortIcon field="updatedAt" />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {paginated.map((project) => {
                  const stale = daysSince(new Date(project.updatedAt)) >= 7
                  return (
                    <tr
                      key={project.id}
                      className={cn(
                        "hover:bg-[#f8fafc] transition-colors duration-100 cursor-pointer group",
                        stale && "bg-amber-50/40"
                      )}
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/projects/${project.id}`}
                          className="text-xs font-mono text-[#64748b] group-hover:text-[#0a1628]"
                        >
                          {project.doNumber}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <Link href={`/projects/${project.id}`} className="block">
                          <p className="font-medium text-[#0f172a] group-hover:text-[#0a1628]">
                            {project.clientName}
                          </p>
                          <p className="text-xs text-[#64748b] mt-0.5">{project.name}</p>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-sm text-[#64748b]">
                          {project.owner.name ?? "Unassigned"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge label={getStatusLabel(project.status)} className={getStatusClasses(project.status)} />
                      </td>
                      <td className="px-5 py-3.5 w-36">
                        <ProgressBar value={project.progressPercent} showLabel />
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge label={getPriorityLabel(project.priority)} className={getPriorityClasses(project.priority)} />
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={cn("text-sm font-medium", project._count.risks > 0 ? "text-red-600" : "text-[#94a3b8]")}>
                          {project._count.risks}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={cn("text-sm", stale ? "text-amber-600 font-medium" : "text-[#64748b]")}>
                          {formatDate(project.updatedAt)}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile card list — shown below md */}
          <div className="md:hidden divide-y divide-[#f1f5f9]">
            {paginated.map((project) => {
              const stale = daysSince(new Date(project.updatedAt)) >= 7
              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className={cn(
                    "block px-4 py-4 hover:bg-[#f8fafc] transition-colors",
                    stale && "bg-amber-50/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#0f172a] truncate">{project.clientName}</p>
                      <p className="text-xs text-[#64748b] mt-0.5 truncate">{project.name}</p>
                    </div>
                    <Badge label={getStatusLabel(project.status)} className={getStatusClasses(project.status)} />
                  </div>
                  <div className="mb-2">
                    <ProgressBar value={project.progressPercent} showLabel />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#94a3b8]">{project.doNumber}</span>
                      <Badge label={getPriorityLabel(project.priority)} className={getPriorityClasses(project.priority)} />
                    </div>
                    <span className={cn("text-xs", stale ? "text-amber-600 font-medium" : "text-[#94a3b8]")}>
                      {formatDate(project.updatedAt)}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </>
      )}

      {/* Footer */}
      {filtered.length > 0 && (
        <div className="px-4 sm:px-5 py-3 border-t border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-[#94a3b8]">
            {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} projects
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-xs border border-[#e2e8f0] rounded-lg bg-white text-[#64748b] hover:bg-[#f8fafc] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={cn(
                    "px-3 py-1.5 text-xs border rounded-lg transition-colors",
                    p === page
                      ? "bg-[#0a1628] text-white border-[#0a1628]"
                      : "border-[#e2e8f0] bg-white text-[#64748b] hover:bg-[#f8fafc]"
                  )}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-xs border border-[#e2e8f0] rounded-lg bg-white text-[#64748b] hover:bg-[#f8fafc] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}