"use client"

import { useState } from "react"
import ReactMarkdown from "react-markdown"
import {
  RiFileTextLine,
  RiAddLine,
  RiRobotLine,
  RiCheckboxCircleLine,
  RiCheckboxBlankCircleLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiDownloadLine,
} from "react-icons/ri"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { Select } from "@/components/ui/select"
import { EmptyState } from "@/components/ui/empty-state"
import { formatDate, cn } from "@/lib/utils"

type Project = {
  id: string
  name: string
  clientName: string
  doNumber: string
}

type Report = {
  id: string
  title: string
  reportType: string
  content: string
  createdAt: Date
  generator: { id: string; name: string | null }
  projects: {
    project: { id: string; name: string; clientName: string }
  }[]
}

type Props = {
  reports: Report[]
  projects: Project[]
  canGenerate: boolean
}

const reportTypeOptions = [
  { value: "WEEKLY_SUMMARY", label: "Weekly Status Summary" },
  { value: "PROJECT_SNAPSHOT", label: "Project Snapshot" },
  { value: "RISK_REPORT", label: "Risk Report" },
]

const reportTypeLabel: Record<string, string> = {
  WEEKLY_SUMMARY: "Weekly Summary",
  PROJECT_SNAPSHOT: "Project Snapshot",
  RISK_REPORT: "Risk Report",
}

const reportTypeBadgeClasses: Record<string, string> = {
  WEEKLY_SUMMARY: "bg-blue-50 text-blue-700",
  PROJECT_SNAPSHOT: "bg-purple-50 text-purple-700",
  RISK_REPORT: "bg-red-50 text-red-700",
}

export function ReportsClient({ reports, projects, canGenerate }: Props) {
  const [localReports, setLocalReports] = useState(reports)
  const [showModal, setShowModal] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reportType, setReportType] = useState("WEEKLY_SUMMARY")
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([])

  const toggleProject = (id: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }

  const selectAll = () => setSelectedProjectIds(projects.map((p) => p.id))

  const handleDownload = (report: Report) => {
    const blob = new Blob([report.content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${report.title}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleGenerate = async () => {
    if (selectedProjectIds.length === 0) {
      setError("Select at least one project.")
      return
    }
    setError(null)
    setGenerating(true)

    try {
      const res = await fetch("/api/ai/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectIds: selectedProjectIds, reportType }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? "Failed to generate report.")
        return
      }

      setLocalReports((prev) => [data, ...prev])
      setShowModal(false)
      setSelectedProjectIds([])
      setReportType("WEEKLY_SUMMARY")
      setExpanded(data.id)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setGenerating(false)
    }
  }

  return (
    <>
      {/* Header row */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#64748b]">
          {localReports.length} report{localReports.length !== 1 ? "s" : ""} generated
        </p>
        {canGenerate && (
          <Button onClick={() => setShowModal(true)}>
            <RiAddLine size={16} />
            Generate Report
          </Button>
        )}
      </div>

      {localReports.length === 0 ? (
        <EmptyState
          icon={RiFileTextLine}
          title="No reports yet"
          description="Generate your first AI status report to get started."
        />
      ) : (
        <div className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden divide-y divide-[#f1f5f9]">
          {localReports.map((report) => {
            const isOpen = expanded === report.id
            return (
              <div key={report.id}>
                {/* Report row — collapsed by default */}
                <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#f8fafc] transition-colors">
                  {/* Type badge */}
                  <span
                    className={cn(
                      "shrink-0 text-xs font-medium px-2 py-0.5 rounded-full",
                      reportTypeBadgeClasses[report.reportType] ?? "bg-slate-100 text-slate-600"
                    )}
                  >
                    {reportTypeLabel[report.reportType]}
                  </span>

                  {/* Title and meta — clickable to expand */}
                  <button
                    className="flex-1 text-left min-w-0"
                    onClick={() => setExpanded(isOpen ? null : report.id)}
                  >
                    <p className="text-sm font-medium text-[#0f172a] truncate">
                      {report.title}
                    </p>
                    <p className="text-xs text-[#94a3b8] mt-0.5">
                      {formatDate(report.createdAt)} &middot; {report.generator.name} &middot;{" "}
                      {report.projects.map((p) => p.project.clientName).join(", ")}
                    </p>
                  </button>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleDownload(report)}
                      className="p-1.5 rounded-md text-[#94a3b8] hover:text-[#0f172a] hover:bg-[#f1f5f9] transition-colors"
                      title="Download"
                    >
                      <RiDownloadLine size={15} />
                    </button>
                    <button
                      onClick={() => setExpanded(isOpen ? null : report.id)}
                      className="p-1.5 rounded-md text-[#94a3b8] hover:text-[#0f172a] hover:bg-[#f1f5f9] transition-colors"
                    >
                      {isOpen ? (
                        <RiArrowUpSLine size={16} />
                      ) : (
                        <RiArrowDownSLine size={16} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded report content */}
                {isOpen && (
                  <div className="px-5 pb-6 pt-4 bg-[#fafbfc] border-t border-[#f1f5f9]">
                    <div
                      className="prose prose-sm max-w-none
                        prose-headings:text-[#0f172a] prose-headings:font-semibold prose-headings:mt-4 prose-headings:mb-2
                        prose-h1:text-base prose-h2:text-sm prose-h3:text-sm
                        prose-p:text-[#374151] prose-p:leading-relaxed prose-p:my-1.5
                        prose-strong:text-[#0f172a] prose-strong:font-semibold
                        prose-li:text-[#374151] prose-li:my-0.5
                        prose-ul:my-2 prose-ol:my-2
                        prose-hr:border-[#e2e8f0] prose-hr:my-4"
                    >
                      <ReactMarkdown>{report.content}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Generate modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setError(null)
          setSelectedProjectIds([])
        }}
        title="Generate Report"
        size="md"
      >
        <div className="flex flex-col gap-5">
          <Select
            label="Report Type"
            options={reportTypeOptions}
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
          />

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-[#0f172a]">
                Select Projects
              </label>
              <button
                onClick={selectAll}
                className="text-xs text-[#1a3560] hover:underline"
              >
                Select all
              </button>
            </div>

            <div className="border border-[#e2e8f0] rounded-lg divide-y divide-[#f1f5f9] max-h-56 overflow-y-auto">
              {projects.map((project) => {
                const selected = selectedProjectIds.includes(project.id)
                return (
                  <button
                    key={project.id}
                    onClick={() => toggleProject(project.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors",
                      selected ? "bg-[#f0f4fa]" : "hover:bg-[#f8fafc]"
                    )}
                  >
                    <span
                      className={cn(
                        "shrink-0",
                        selected ? "text-[#0a1628]" : "text-[#cbd5e1]"
                      )}
                    >
                      {selected ? (
                        <RiCheckboxCircleLine size={17} />
                      ) : (
                        <RiCheckboxBlankCircleLine size={17} />
                      )}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm text-[#0f172a]">
                        {project.clientName}
                      </span>
                      <span className="text-xs text-[#94a3b8]">
                        {project.name} · {project.doNumber}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {error}
            </p>
          )}

          {generating && (
            <p className="text-sm text-[#64748b] text-center">
              AI is generating your report — this may take a few seconds...
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowModal(false)}
              disabled={generating}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleGenerate} loading={generating}>
              <RiRobotLine size={14} />
              Generate
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}