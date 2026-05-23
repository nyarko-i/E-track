import * as XLSX from "xlsx"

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
  milestones: {
    title: string
    isCompleted: boolean
    completedAt: Date | string | null
  }[]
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

function formatD(date: Date | string | null | undefined): string {
  if (!date) return "—"
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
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

function priorityLabel(s: string): string {
  const map: Record<string, string> = {
    LOW: "Low",
    MEDIUM: "Medium",
    HIGH: "High",
    CRITICAL: "Critical",
  }
  return map[s] ?? s
}

export function exportProjectsToExcel(projects: ExportProject[]) {
  const wb = XLSX.utils.book_new()
  const date = new Date().toLocaleDateString("en-GB")

  // ---------------------------------------------------------------------------
  // SUMMARY SHEET
  // ---------------------------------------------------------------------------
  const summaryRows: (string | number)[][] = [
    ["E-TRACK — PROJECT STATUS EXPORT"],
    [`Generated: ${date}`, "", "", "", "", "", "", ""],
    [],
    [
      "DO Number",
      "Client",
      "Project",
      "Owner",
      "Status",
      "Priority",
      "Progress",
      "Start Date",
      "End Date",
    ],
    ...projects.map((p) => [
      p.doNumber,
      p.clientName,
      p.name,
      p.owner.name ?? "Unassigned",
      statusLabel(p.status),
      priorityLabel(p.priority),
      `${p.progressPercent}%`,
      formatD(p.startDate),
      formatD(p.endDate),
    ]),
    [],
    [`Total projects: ${projects.length}`],
    [
      `Completed: ${projects.filter((p) => p.status === "COMPLETED").length}`,
    ],
    [
      `Active: ${projects.filter((p) => p.status !== "COMPLETED").length}`,
    ],
  ]

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows)
  summarySheet["!cols"] = [
    { wch: 14 },
    { wch: 30 },
    { wch: 26 },
    { wch: 18 },
    { wch: 20 },
    { wch: 12 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
  ]
  summarySheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 8 } }]
  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary")

  // ---------------------------------------------------------------------------
  // ONE SHEET PER PROJECT
  // ---------------------------------------------------------------------------
  projects.forEach((p) => {
    const sheetName = p.doNumber.replace(/[^a-zA-Z0-9\-]/g, "").slice(0, 31)
    const rows: (string | number)[][] = []

    // Project header block
    rows.push([`${p.clientName} — ${p.name}`])
    rows.push([])
    rows.push(["DO Number", p.doNumber, "", "Status", statusLabel(p.status)])
    rows.push(["Owner", p.owner.name ?? "Unassigned", "", "Priority", priorityLabel(p.priority)])
    rows.push(["Start Date", formatD(p.startDate), "", "End Date", formatD(p.endDate)])
    rows.push(["Progress", `${p.progressPercent}%`])
    rows.push([])

    // Milestones section
    rows.push(["MILESTONES"])
    rows.push(["#", "Milestone", "Completed", "Date Completed"])
    if (p.milestones.length === 0) {
      rows.push(["", "No milestones recorded."])
    } else {
      p.milestones.forEach((m, i) => {
        rows.push([
          i + 1,
          m.title,
          m.isCompleted ? "Yes" : "No",
          m.isCompleted ? formatD(m.completedAt) : "—",
        ])
      })
    }
    const completed = p.milestones.filter((m) => m.isCompleted).length
    rows.push([
      "",
      `${completed} of ${p.milestones.length} milestones completed`,
    ])
    rows.push([])

    // Progress updates section
    rows.push(["PROGRESS UPDATES"])
    rows.push(["Date", "Author", "Status", "Progress Notes", "Priorities", "Risks / Blockers"])
    if (p.updates.length === 0) {
      rows.push(["", "", "", "No updates recorded."])
    } else {
      p.updates.forEach((u) => {
        rows.push([
          formatD(u.updateDate),
          u.author.name ?? "Unknown",
          statusLabel(u.statusSnapshot),
          u.progressNotes ?? "—",
          u.priorityNotes ?? "—",
          u.risksNotes ?? "—",
        ])
      })
    }
    rows.push([])

    // Risk register section
    rows.push(["RISK REGISTER"])
    rows.push(["#", "Risk Title", "Severity", "Status", "Description"])
    if (p.risks.length === 0) {
      rows.push(["", "No risks recorded."])
    } else {
      p.risks.forEach((r, i) => {
        rows.push([
          i + 1,
          r.title,
          r.severity,
          r.status.replace("_", " "),
          r.description ?? "—",
        ])
      })
    }
    rows.push([])
    rows.push([`Exported from E-Track on ${date}`])

    const sheet = XLSX.utils.aoa_to_sheet(rows)
    sheet["!cols"] = [
      { wch: 4 },
      { wch: 30 },
      { wch: 14 },
      { wch: 40 },
      { wch: 40 },
      { wch: 40 },
    ]
    XLSX.utils.book_append_sheet(wb, sheet, sheetName)
  })

  const dateStr = new Date().toISOString().split("T")[0]
  XLSX.writeFile(wb, `ETrack-Export-${dateStr}.xlsx`)
}