import * as XLSX from "xlsx"

// Generates and downloads an Excel workbook containing all project data.
// Each project gets its own sheet. Used for offline reference and
// manual upload to SharePoint when needed.

type ExportProject = {
  doNumber: string
  clientName: string
  name: string
  status: string
  priority: string
  progressPercent: number
  startDate: Date | string
  endDate: Date | string | null
  owner: { name: string | null }
  milestones: { title: string; isCompleted: boolean; completedAt: Date | string | null }[]
  updates: {
    updateDate: Date | string
    progressNotes: string | null
    priorityNotes: string | null
    risksNotes: string | null
    statusSnapshot: string
    author: { name: string | null }
  }[]
  risks: {
    title: string
    description: string | null
    severity: string
    status: string
  }[]
}

function formatD(date: Date | string | null): string {
  if (!date) return ""
  return new Date(date).toLocaleDateString("en-GB")
}

function statusLabel(s: string): string {
  const map: Record<string, string> = {
    ON_TRACK: "On Track",
    AT_RISK: "At Risk",
    DELAYED: "Delayed",
    COMPLETED: "Completed",
    AWAITING_HARDWARE: "Awaiting Hardware",
  }
  return map[s] ?? s
}

export function exportProjectsToExcel(projects: ExportProject[]) {
  const wb = XLSX.utils.book_new()

  // Summary sheet — one row per project.
  const summaryData = [
    ["DO Number", "Client", "Project", "Owner", "Status", "Priority", "Progress %", "Start Date", "End Date"],
    ...projects.map((p) => [
      p.doNumber,
      p.clientName,
      p.name,
      p.owner.name ?? "",
      statusLabel(p.status),
      p.priority,
      p.progressPercent,
      formatD(p.startDate),
      formatD(p.endDate),
    ]),
  ]
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
  summarySheet["!cols"] = [14, 28, 24, 18, 18, 12, 12, 14, 14].map((w) => ({ wch: w }))
  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary")

  // One sheet per project with milestones, updates, and risks.
  projects.forEach((p) => {
    const sheetName = p.doNumber.replace(/[^a-zA-Z0-9\-]/g, "").slice(0, 31)
    const rows: (string | number)[][] = []

    rows.push(["E-Track Export — " + p.clientName])
    rows.push(["DO Number", p.doNumber])
    rows.push(["Status", statusLabel(p.status)])
    rows.push(["Progress", p.progressPercent + "%"])
    rows.push([])

    rows.push(["MILESTONES"])
    rows.push(["Title", "Completed", "Date Completed"])
    p.milestones.forEach((m) => {
      rows.push([m.title, m.isCompleted ? "Yes" : "No", formatD(m.completedAt)])
    })
    rows.push([])

    rows.push(["PROGRESS UPDATES"])
    rows.push(["Date", "Author", "Status", "Progress", "Priorities", "Risks"])
    p.updates.forEach((u) => {
      rows.push([
        formatD(u.updateDate),
        u.author.name ?? "",
        statusLabel(u.statusSnapshot),
        u.progressNotes ?? "",
        u.priorityNotes ?? "",
        u.risksNotes ?? "",
      ])
    })
    rows.push([])

    rows.push(["RISK REGISTER"])
    rows.push(["Title", "Severity", "Status", "Description"])
    p.risks.forEach((r) => {
      rows.push([r.title, r.severity, r.status, r.description ?? ""])
    })

    const sheet = XLSX.utils.aoa_to_sheet(rows)
    sheet["!cols"] = [24, 14, 14, 36, 36, 36].map((w) => ({ wch: w }))
    XLSX.utils.book_append_sheet(wb, sheet, sheetName)
  })

  const date = new Date().toISOString().split("T")[0]
  XLSX.writeFile(wb, `ETrack-Export-${date}.xlsx`)
}