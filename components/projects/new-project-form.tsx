"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RiAddLine, RiDeleteBinLine } from "react-icons/ri"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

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
  const [milestones, setMilestones] = useState<string[]>([""])

  const userOptions = users.map((u) => ({
    value: u.id,
    label: u.name ?? u.email ?? u.id,
  }))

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
          milestones,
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
          <Button variant="ghost" size="sm" onClick={addMilestone}>
            <RiAddLine size={15} />
            Add
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {milestones.map((milestone, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Milestone ${index + 1}`}
                  value={milestone}
                  onChange={(e) => updateMilestone(index, e.target.value)}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#e2e8f0] bg-white text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-[#1a3560] focus:border-transparent"
                />
                {milestones.length > 1 && (
                  <button
                    onClick={() => removeMilestone(index)}
                    className="p-2 text-[#94a3b8] hover:text-red-500 transition-colors"
                  >
                    <RiDeleteBinLine size={15} />
                  </button>
                )}
              </div>
            ))}
            {milestones.length === 0 && (
              <p className="text-sm text-[#94a3b8]">
                No milestones added. Projects can have milestones added later.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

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