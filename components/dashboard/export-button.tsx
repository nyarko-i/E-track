"use client"

import { useState } from "react"
import { RiDownloadLine } from "react-icons/ri"
import { Button } from "@/components/ui/button"
import { exportProjectsToExcel } from "@/lib/excel-export"

// Fetches all project data from the API and exports it as an Excel workbook.
// Works as a manual export — useful for offline reference and SharePoint uploads.
export function ExportButton() {
  const [loading, setLoading] = useState(false)

  const handleExport = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/projects/export")
      if (!res.ok) return
      const projects = await res.json()
      exportProjectsToExcel(projects)
    } catch (error) {
      console.error("Export failed:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button variant="secondary" size="md" onClick={handleExport} loading={loading}>
      <RiDownloadLine size={16} />
      Export Excel
    </Button>
  )
}