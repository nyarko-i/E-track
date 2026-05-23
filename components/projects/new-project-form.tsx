"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RiAddLine, RiDeleteBinLine, RiCheckboxCircleLine, RiCheckboxBlankCircleLine } from "react-icons/ri"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { STANDARD_MILESTONES, OPTIONAL_MILESTONES } from "@/lib/milestone-templates"
import { cn } from "@/lib/utils"

type User = {
  id: string
  name: string | null
  email: string | null
}

type Props = {
  users: User[]
  currentUserId: string
}

const priorityOptions = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
]

export function NewProjectForm({ users, currentUserId }: Props) {
  const router = useRouter()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [doNumber, setDoNumber] = useState("")
  const [name, setName] = useState("")
  const [clientName, setClientName] = useState("")
  const [ownerId, setOwnerId] = useState(currentUserId)
  const [priority, setPriority] = useState("MEDIUM")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [milestones, setMilestones] = useState<string[]>([])

  // Template picker state — standard milestones pre-selected by default.
  const [useTemplate, setUseTemplate] = useState(false)
  const [templateSelected, setTemplateSelected] = useState<string[]>(
    STANDARD_MILESTONES.map((m) => m.title)
  )

  const userOptions = users.map((u) => ({
    value: u.id,
    label: u.name ?? u.email ?? u.id,
  }))

  const toggleTemplate = (title: string) => {
    setTemplateSelected((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    )
  }

  const applyTemplate = () => {
    setMilestones(templateSelected)
    setUseTemplate(false)
  }

  const addMilestone = () => {
    setMilestones((prev) => [...prev, ""])
  }

  const updateMilestone = (index: number, value: string) => {
    setMilestones((prev) => prev.map((m, i) => (i === index ? value : m)))
  }

  const removeMilestone = (index: number) => {
    setMilestones((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    setError(null)

    if (!doNumber.trim() || !name.trim() || !clientName.trim() || !startDate) {
      setError("DO number, project name, client name, and start date are required.")
      return
    }

    setLoading(true)

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doNumber: doNumber.trim(),
          name: name.trim(),
          clientName: clientName.trim(),
          ownerId,
          priority,
          startDate,
          endDate: endDate || undefined,
          milestones: milestones.filter((m) => m.trim().length > 0),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error ?? "Failed to create project.")
        return
      }

      router.push(`/projects/${data.id}`)
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Project details */}
      <Card>
        <CardHeader>
          <p className="text-sm font-medium text-[#0f172a]">Project Details</p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="DO Number"
                placeholder="e.g. DO-0047796"
                value={doNumber}
                onChange={(e) => setDoNumber(e.target.value)}
              />
              <Select
                label="Priority"
                options={priorityOptions}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              />
            </div>

            <Input
              label="Project Name"
              placeholder="e.g. Nutanix HCI Deployment"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <Input
              label="Client Name"
              placeholder="e.g. Meridian Port Services"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
            />

            <Select
              label="Delivery Owner"
              options={userOptions}
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                hint="Optional"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Milestones */}
      <Card>
        <CardHeader>
          <p className="text-sm font-medium text-[#0f172a]">Milestones</p>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setUseTemplate(true)}
              className="text-[#1a3560]"
            >
              Use template
            </Button>
            <Button variant="ghost" size="sm" onClick={addMilestone}>
              <RiAddLine size={15} />
              Add
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {milestones.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-[#e2e8f0] rounded-lg">
                <p className="text-sm text-[#94a3b8] mb-3">
                  No milestones added yet.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setUseTemplate(true)}
                >
                  Load standard template
                </Button>
              </div>
            ) : (
              milestones.map((milestone, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="text-xs text-[#94a3b8] w-5 text-right shrink-0">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    placeholder={`Milestone ${index + 1}`}
                    value={milestone}
                    onChange={(e) => updateMilestone(index, e.target.value)}
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#e2e8f0] bg-white text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#1a3560] focus:border-transparent"
                  />
                  <button
                    onClick={() => removeMilestone(index)}
                    className="p-2 text-[#94a3b8] hover:text-red-500 transition-colors shrink-0"
                  >
                    <RiDeleteBinLine size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Template picker modal */}
      {useTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        >
          <div className="w-full max-w-md bg-white rounded-xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] shrink-0">
              <h2 className="text-base font-semibold text-[#0f172a]">
                Load Milestone Template
              </h2>
              <button
                onClick={() => setUseTemplate(false)}
                className="text-sm text-[#64748b] hover:text-[#0f172a]"
              >
                Cancel
              </button>
            </div>

            <div className="overflow-y-auto flex-1 px-6 py-4 flex flex-col gap-4">
              <p className="text-sm text-[#64748b]">
                Standard milestones are pre-selected. Deselect any that do not apply,
                and add optional add-ons if needed.
              </p>

              <div>
                <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide mb-2">
                  Standard
                </p>
                <div className="border border-[#e2e8f0] rounded-lg divide-y divide-[#f1f5f9]">
                  {STANDARD_MILESTONES.map((m, i) => {
                    const isSelected = templateSelected.includes(m.title)
                    return (
                      <button
                        key={i}
                        onClick={() => toggleTemplate(m.title)}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors",
                          isSelected ? "bg-[#f0f4fa]" : "hover:bg-[#f8fafc]"
                        )}
                      >
                        <span className={cn(
                          "shrink-0",
                          isSelected ? "text-[#0a1628]" : "text-[#cbd5e1]"
                        )}>
                          {isSelected
                            ? <RiCheckboxCircleLine size={17} />
                            : <RiCheckboxBlankCircleLine size={17} />}
                        </span>
                        <span className="text-sm text-[#0f172a]">{m.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide mb-2">
                  Optional Add-ons
                </p>
                <div className="border border-[#e2e8f0] rounded-lg divide-y divide-[#f1f5f9]">
                  {OPTIONAL_MILESTONES.map((m, i) => {
                    const isSelected = templateSelected.includes(m.title)
                    return (
                      <button
                        key={i}
                        onClick={() => toggleTemplate(m.title)}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors",
                          isSelected ? "bg-[#f0f4fa]" : "hover:bg-[#f8fafc]"
                        )}
                      >
                        <span className={cn(
                          "shrink-0",
                          isSelected ? "text-[#0a1628]" : "text-[#cbd5e1]"
                        )}>
                          {isSelected
                            ? <RiCheckboxCircleLine size={17} />
                            : <RiCheckboxBlankCircleLine size={17} />}
                        </span>
                        <span className="text-sm text-[#0f172a]">{m.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#e2e8f0] flex justify-end gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setUseTemplate(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={applyTemplate}
                disabled={templateSelected.length === 0}
              >
                Apply {templateSelected.length > 0
                  ? `${templateSelected.length} milestone${templateSelected.length !== 1 ? "s" : ""}`
                  : ""}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button
          variant="secondary"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button onClick={handleSubmit} loading={loading}>
          Create Project
        </Button>
      </div>
    </div>
  )
}