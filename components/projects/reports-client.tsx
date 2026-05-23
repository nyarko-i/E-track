"use client"

import { useState } from "react"
import ReactMarkdown from "react-markdown"
import jsPDF from "jspdf"
import {
  RiFileTextLine,
  RiAddLine,
  RiRobotLine,
  RiCheckboxCircleLine,
  RiCheckboxBlankCircleLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiDownloadLine,
  RiDeleteBinLine,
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

// Strips all markdown syntax and returns clean plain text lines
// with structural metadata so the PDF renderer can style each line.
type LineType = "h1" | "h2" | "h3" | "bullet" | "numbered" | "blank" | "text"

type ParsedLine = {
  type: LineType
  text: string
  bold?: boolean
}

function parseMarkdown(content: string): ParsedLine[] {
  const result: ParsedLine[] = []

  const stripInline = (str: string): string =>
    str
      .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/`(.+?)`/g, "$1")
      .trim()

  const lines = content.split("\n")

  for (const raw of lines) {
    const line = raw.trim()

    if (!line) {
      result.push({ type: "blank", text: "" })
      continue
    }

    if (line.startsWith("### ")) {
      result.push({ type: "h3", text: stripInline(line.slice(4)) })
      continue
    }
    if (line.startsWith("## ")) {
      result.push({ type: "h2", text: stripInline(line.slice(3)) })
      continue
    }
    if (line.startsWith("# ")) {
      result.push({ type: "h1", text: stripInline(line.slice(2)) })
      continue
    }

    // Bold-only line acting as a section heading — **1. Executive Summary**
    const boldHeading = line.match(/^\*\*(.+?)\*\*$/)
    if (boldHeading) {
      result.push({ type: "h2", text: boldHeading[1] })
      continue
    }

    if (line === "---" || line === "***" || line === "___") {
      result.push({ type: "blank", text: "---" })
      continue
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      result.push({ type: "bullet", text: stripInline(line.slice(2)) })
      continue
    }

    if (/^\d+\.\s/.test(line)) {
      result.push({ type: "numbered", text: stripInline(line.replace(/^\d+\.\s/, "")) })
      continue
    }

    // Paragraph — if it contains multiple bold labels split onto separate lines.
    const boldLabelPattern = /\*\*([^*]+?:)\*\*\s*([^*]*?)(?=\*\*|$)/g
    const boldLabels = [...line.matchAll(/\*\*[^*]+:\*\*/g)]

    if (boldLabels.length > 1) {
      const matches = [...line.matchAll(boldLabelPattern)]
      for (const match of matches) {
        const label = match[1].trim()
        const value = match[2].trim()
        if (label || value) {
          result.push({
            type: "text",
            text: value ? `${label} ${value}` : label,
            bold: false,
          })
        }
      }
      continue
    }

    result.push({ type: "text", text: stripInline(line) })
  }

  return result
}

export function ReportsClient({ reports, projects, canGenerate }: Props) {
  const [localReports, setLocalReports] = useState(reports)
  const [showModal, setShowModal] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reportType, setReportType] = useState("WEEKLY_SUMMARY")
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([])
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/reports/${id}`, { method: "DELETE" })
      if (!res.ok) return
      setLocalReports((prev) => prev.filter((r) => r.id !== id))
      setConfirmDeleteId(null)
      if (expanded === id) setExpanded(null)
    } catch {
    } finally {
      setDeletingId(null)
    }
  }

  const toggleProject = (id: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }

  const selectAll = () => setSelectedProjectIds(projects.map((p) => p.id))

  const handleDownload = (report: Report) => {
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" })

    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    const marginL = 20
    const marginR = 20
    const marginT = 20
    const marginB = 20
    const contentW = pageW - marginL - marginR
    let y = marginT

    const brand = [10, 22, 40] as [number, number, number]   // #0a1628
    const dark = [15, 23, 42] as [number, number, number]    // #0f172a
    const muted = [100, 116, 139] as [number, number, number] // #64748b
    const border = [226, 232, 240] as [number, number, number] // #e2e8f0

    const checkPage = (needed: number) => {
      if (y + needed > pageH - marginB) {
        // Footer on current page before adding new one.
        addFooter()
        doc.addPage()
        y = marginT
      }
    }

    const addFooter = () => {
      const footerY = pageH - 12
      doc.setDrawColor(...border)
      doc.setLineWidth(0.3)
      doc.line(marginL, footerY - 2, pageW - marginR, footerY - 2)
      doc.setFontSize(7.5)
      doc.setTextColor(...muted)
      doc.setFont("helvetica", "normal")
      doc.text("E-Track — Internal Use Only", marginL, footerY + 2)
      doc.text(
        report.title,
        pageW - marginR,
        footerY + 2,
        { align: "right" }
      )
    }

    // -------------------------------------------------------------------------
    // Cover / header block
    // -------------------------------------------------------------------------
    doc.setFontSize(7.5)
    doc.setTextColor(...muted)
    doc.setFont("helvetica", "normal")
    doc.text("ENABLE IT GHANA — E-TRACK", marginL, y)
    y += 7

    doc.setFontSize(18)
    doc.setTextColor(...brand)
    doc.setFont("helvetica", "bold")
    const titleLines = doc.splitTextToSize(report.title, contentW) as string[]
    doc.text(titleLines, marginL, y)
    y += titleLines.length * 8 + 2

    const projectNames = report.projects
      .map((p) => p.project.clientName)
      .join(", ")
    const dateStr = new Date(report.createdAt).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })

    doc.setFontSize(8.5)
    doc.setTextColor(...muted)
    doc.setFont("helvetica", "normal")
    doc.text(
      `Generated by ${report.generator.name ?? "E-Track"}   ·   Projects: ${projectNames}   ·   ${dateStr}`,
      marginL,
      y
    )
    y += 6

    // Divider line under header.
    doc.setDrawColor(...brand)
    doc.setLineWidth(0.8)
    doc.line(marginL, y, pageW - marginR, y)
    y += 8

    // -------------------------------------------------------------------------
    // Body content
    // -------------------------------------------------------------------------
    const parsed = parseMarkdown(report.content)
    let numberedIndex = 0

    for (const line of parsed) {
      if (line.type === "blank") {
        if (line.text === "---") {
          checkPage(6)
          doc.setDrawColor(...border)
          doc.setLineWidth(0.3)
          doc.line(marginL, y, pageW - marginR, y)
          y += 5
        } else {
          y += 3
        }
        continue
      }

      if (line.type === "h1") {
        checkPage(12)
        y += 4
        doc.setFontSize(13)
        doc.setTextColor(...brand)
        doc.setFont("helvetica", "bold")
        const wrapped = doc.splitTextToSize(line.text, contentW) as string[]
        doc.text(wrapped, marginL, y)
        y += wrapped.length * 6.5 + 1
        // Underline
        doc.setDrawColor(...border)
        doc.setLineWidth(0.3)
        doc.line(marginL, y, pageW - marginR, y)
        y += 4
        continue
      }

      if (line.type === "h2") {
        checkPage(10)
        y += 3
        doc.setFontSize(11)
        doc.setTextColor(...brand)
        doc.setFont("helvetica", "bold")
        const wrapped = doc.splitTextToSize(line.text, contentW) as string[]
        doc.text(wrapped, marginL, y)
        y += wrapped.length * 6 + 3
        continue
      }

      if (line.type === "h3") {
        checkPage(8)
        y += 2
        doc.setFontSize(10)
        doc.setTextColor(...dark)
        doc.setFont("helvetica", "bold")
        const wrapped = doc.splitTextToSize(line.text, contentW) as string[]
        doc.text(wrapped, marginL, y)
        y += wrapped.length * 5.5 + 2
        continue
      }

      if (line.type === "bullet") {
        numberedIndex = 0
        checkPage(7)
        doc.setFontSize(9.5)
        doc.setTextColor(...dark)
        doc.setFont("helvetica", "normal")
        // Bullet dot
        doc.text("•", marginL + 2, y)
        const wrapped = doc.splitTextToSize(line.text, contentW - 8) as string[]
        doc.text(wrapped, marginL + 7, y)
        y += wrapped.length * 5.5 + 1.5
        continue
      }

      if (line.type === "numbered") {
        numberedIndex += 1
        checkPage(7)
        doc.setFontSize(9.5)
        doc.setTextColor(...dark)
        doc.setFont("helvetica", "normal")
        doc.text(`${numberedIndex}.`, marginL + 2, y)
        const wrapped = doc.splitTextToSize(line.text, contentW - 8) as string[]
        doc.text(wrapped, marginL + 8, y)
        y += wrapped.length * 5.5 + 1.5
        continue
      }

      // Regular text
      numberedIndex = 0
      checkPage(7)
      doc.setFontSize(9.5)
      doc.setTextColor(...dark)
      doc.setFont("helvetica", "normal")
      const wrapped = doc.splitTextToSize(line.text, contentW) as string[]
      doc.text(wrapped, marginL, y)
      y += wrapped.length * 5.5 + 2
    }

    // Footer on last page.
    addFooter()

    const fileName = report.title
      .replace(/[^a-z0-9\s-]/gi, "")
      .replace(/\s+/g, "-")
      .toLowerCase()

    doc.save(`${fileName}.pdf`)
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
                <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#f8fafc] transition-colors">
                  <span
                    className={cn(
                      "shrink-0 text-xs font-medium px-2 py-0.5 rounded-full",
                      reportTypeBadgeClasses[report.reportType] ??
                        "bg-slate-100 text-slate-600"
                    )}
                  >
                    {reportTypeLabel[report.reportType]}
                  </span>

                  <button
                    className="flex-1 text-left min-w-0"
                    onClick={() => setExpanded(isOpen ? null : report.id)}
                  >
                    <p className="text-sm font-medium text-[#0f172a] truncate">
                      {report.title}
                    </p>
                    <p className="text-xs text-[#94a3b8] mt-0.5">
                      {formatDate(report.createdAt)} &middot;{" "}
                      {report.generator.name} &middot;{" "}
                      {report.projects
                        .map((p) => p.project.clientName)
                        .join(", ")}
                    </p>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleDownload(report)}
                      className="p-1.5 rounded-md text-[#94a3b8] hover:text-[#0f172a] hover:bg-[#f1f5f9] transition-colors"
                      title="Download as PDF"
                    >
                      <RiDownloadLine size={15} />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(report.id)}
                      className="p-1.5 rounded-md text-[#94a3b8] hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Delete report"
                    >
                      <RiDeleteBinLine size={15} />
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
      {/* Delete confirmation modal */}
      <Modal
        isOpen={!!confirmDeleteId}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete Report"
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#64748b]">
            This report will be permanently deleted and cannot be recovered.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDeleteId(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={!!deletingId}
              onClick={() => confirmDeleteId && handleDelete(confirmDeleteId)}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}