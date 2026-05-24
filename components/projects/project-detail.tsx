"use client"
import { MilestoneTemplatePicker } from "@/components/projects/milestone-template-picker"
import { useState } from "react"
import Link from "next/link"
import {
  RiArrowLeftLine,
  RiCheckboxCircleLine,
  RiCheckboxBlankCircleLine,
  RiAddLine,
  RiAlertLine,
  RiTimeLine,
  RiFileTextLine,
  RiRobotLine,
  RiDeleteBinLine,
  RiSparklingLine,
} from "react-icons/ri"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ProgressBar } from "@/components/ui/progress-bar"
import { EmptyState } from "@/components/ui/empty-state"
import { Modal } from "@/components/ui/modal"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  getStatusLabel,
  getStatusClasses,
  getPriorityLabel,
  getPriorityClasses,
  getRiskSeverityClasses,
  formatDate,
  cn,
} from "@/lib/utils"
import type { ProjectFull } from "@/types"
import type { Milestone, ProjectUpdate, Risk, MeetingMinutes, User } from "@prisma/client"

type SafeUser = Pick<User, "id" | "name" | "email">

type Props = {
  project: ProjectFull
  users: SafeUser[]
  currentUserId: string
  canEdit: boolean
}

type Tab = "milestones" | "updates" | "risks" | "minutes"

export function ProjectDetail({ project, users, canEdit }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("milestones")
  const [localProject, setLocalProject] = useState(project)
  const [aiSummary, setAiSummary] = useState<string | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [showSummaryModal, setShowSummaryModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "milestones", label: "Milestones", count: localProject.milestones.length },
    { id: "updates", label: "Updates", count: localProject.updates.length },
    { id: "risks", label: "Risks", count: localProject.risks.filter(r => r.status !== "RESOLVED").length },
    { id: "minutes", label: "Minutes", count: localProject.minutes.length },
  ]

  const handleAiSummary = async () => {
    setLoadingSummary(true)
    setShowSummaryModal(true)
    setAiSummary(null)
    try {
      const res = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: localProject.id }),
      })
      const data = await res.json()
      if (res.ok) setAiSummary(data.summary)
      else setAiSummary("Failed to generate summary. Please try again.")
    } catch {
      setAiSummary("Something went wrong. Please try again.")
    } finally {
      setLoadingSummary(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/projects/${localProject.id}`, {
        method: "DELETE",
      })
      if (!res.ok) return
      window.location.href = "/"
    } catch {
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Back link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-[#64748b] hover:text-[#0f172a] transition-colors w-fit"
      >
        <RiArrowLeftLine size={15} />
        Dashboard
      </Link>

      {/* Project header */}
      <div className="bg-white border border-[#e2e8f0] rounded-xl p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-[#64748b] bg-[#f8fafc] border border-[#e2e8f0] px-2 py-0.5 rounded">
                {localProject.doNumber}
              </span>
              {canEdit ? (
                <select
                  value={localProject.status}
                  onChange={async (e) => {
                    const newStatus = e.target.value
                    try {
                      const res = await fetch(`/api/projects/${localProject.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: newStatus }),
                      })
                      if (!res.ok) return
                      setLocalProject((p) => ({ ...p, status: newStatus as typeof p.status }))
                      await fetch("/api/revalidate", { method: "POST" })
                    } catch {}
                  }}
                  className={cn(
                    "text-xs font-medium px-2.5 py-0.5 rounded-full border cursor-pointer",
                    "focus:outline-none focus:ring-2 focus:ring-[#1a3560]",
                    getStatusClasses(localProject.status)
                  )}
                >
                  <option value="ON_TRACK">On Track</option>
                  <option value="AT_RISK">At Risk</option>
                  <option value="DELAYED">Delayed</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="AWAITING_HARDWARE">Awaiting Hardware</option>
                </select>
              ) : (
                <Badge
                  label={getStatusLabel(localProject.status)}
                  className={getStatusClasses(localProject.status)}
                />
              )}
              <Badge
                label={getPriorityLabel(localProject.priority)}
                className={getPriorityClasses(localProject.priority)}
              />
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-[#0f172a] leading-tight">
              {localProject.clientName}
            </h1>
            <p className="text-sm text-[#64748b]">{localProject.name}</p>
          </div>

          {/* Actions + owner */}
          <div className="flex flex-col items-end gap-2 shrink-0">
            <div className="flex items-center gap-2">
              {canEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDeleteModal(true)}
                  className="text-red-500 hover:text-red-600 hover:bg-red-50"
                >
                  <RiDeleteBinLine size={14} />
                  <span className="hidden sm:inline">Delete</span>
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={handleAiSummary}
                loading={loadingSummary}
                className="text-[#1a3560] border-[#c5d0e0] whitespace-nowrap"
              >
                <RiSparklingLine size={14} />
                <span className="hidden sm:inline">AI Summary</span>
              </Button>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#94a3b8]">Owner</p>
              <p className="text-sm font-medium text-[#0f172a] mt-0.5">
                {localProject.owner.name ?? localProject.owner.email}
              </p>
            </div>
          </div>
        </div>

        {/* Progress + dates */}
        <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-[#f1f5f9] grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div>
            <p className="text-xs text-[#94a3b8] mb-1.5">Overall Progress</p>
            <ProgressBar value={localProject.progressPercent} showLabel />
          </div>
          <div>
            <p className="text-xs text-[#94a3b8]">Start Date</p>
            <p className="text-sm text-[#0f172a] mt-0.5">{formatDate(localProject.startDate)}</p>
          </div>
          <div>
            <p className="text-xs text-[#94a3b8]">End Date</p>
            <p className="text-sm text-[#0f172a] mt-0.5">
              {localProject.endDate ? formatDate(localProject.endDate) : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0.5 border-b border-[#e2e8f0] overflow-x-auto scrollbar-none">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "px-3 sm:px-4 py-2.5 text-sm font-medium border-b-2 transition-colors duration-150 -mb-px whitespace-nowrap",
              activeTab === tab.id
                ? "border-[#0a1628] text-[#0a1628]"
                : "border-transparent text-[#64748b] hover:text-[#0f172a]"
            )}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className={cn(
                "ml-1.5 text-xs px-1.5 py-0.5 rounded-full",
                activeTab === tab.id
                  ? "bg-[#e8edf5] text-[#0a1628]"
                  : "bg-[#f1f5f9] text-[#64748b]"
              )}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "milestones" && (
        <MilestonesTab
          milestones={localProject.milestones}
          projectId={localProject.id}
          canEdit={canEdit}
          onUpdate={(milestones, progressPercent) =>
            setLocalProject((p) => ({ ...p, milestones, progressPercent }))
          }
        />
      )}
      {activeTab === "updates" && (
        <UpdatesTab
          updates={localProject.updates}
          projectId={localProject.id}
          status={localProject.status}
          canEdit={canEdit}
          onUpdate={(updates) => setLocalProject((p) => ({ ...p, updates }))}
        />
      )}
      {activeTab === "risks" && (
        <RisksTab
          risks={localProject.risks}
          projectId={localProject.id}
          users={users}
          canEdit={canEdit}
          onUpdate={(risks) => setLocalProject((p) => ({ ...p, risks }))}
        />
      )}
      {activeTab === "minutes" && (
        <MinutesTab
          minutes={localProject.minutes}
          projectId={localProject.id}
          canEdit={canEdit}
        />
      )}

      {/* Delete project confirmation modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Project"
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#64748b]">
            Are you sure you want to delete{" "}
            <span className="font-medium text-[#0f172a]">
              {localProject.clientName}
            </span>
            ? This will permanently remove all milestones, updates, risks, and
            meeting minutes. This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowDeleteModal(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={deleting}
              onClick={handleDelete}
            >
              Delete Project
            </Button>
          </div>
        </div>
      </Modal>

      {/* AI Summary modal */}
      <Modal
        isOpen={showSummaryModal}
        onClose={() => setShowSummaryModal(false)}
        title="AI Project Summary"
        size="md"
      >
        <div className="flex flex-col gap-3">
          {loadingSummary ? (
            <div className="flex items-center gap-3 py-4">
              <span className="inline-block w-4 h-4 border-2 border-[#0a1628] border-t-transparent rounded-full animate-spin shrink-0" />
              <p className="text-sm text-[#64748b]">Generating summary...</p>
            </div>
          ) : (
            <p className="text-sm text-[#0f172a] leading-relaxed">{aiSummary}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            {aiSummary && !loadingSummary && (
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const { jsPDF } = await import("jspdf")
                  const doc = new jsPDF()
                  const pageWidth = doc.internal.pageSize.getWidth()
                  const margin = 20
                  const maxWidth = pageWidth - margin * 2

                  doc.setFontSize(16)
                  doc.setFont("helvetica", "bold")
                  doc.text("AI Project Summary", margin, 20)

                  doc.setFontSize(11)
                  doc.setFont("helvetica", "normal")
                  doc.text(`Project: ${localProject.clientName}`, margin, 32)
                  doc.text(`DO Number: ${localProject.doNumber}`, margin, 40)
                  doc.text(`Generated: ${new Date().toLocaleDateString("en-GB")}`, margin, 48)

                  doc.setDrawColor(200, 200, 200)
                  doc.line(margin, 54, pageWidth - margin, 54)

                  doc.setFontSize(11)
                  const lines = doc.splitTextToSize(aiSummary ?? "", maxWidth)
                  doc.text(lines, margin, 64)

                  doc.save(`${localProject.doNumber}-AI-Summary.pdf`)
                }}
              >
                Download PDF
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => setShowSummaryModal(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Milestones tab
// ---------------------------------------------------------------------------

type MilestonesTabProps = {
  milestones: Milestone[]
  projectId: string
  canEdit: boolean
  onUpdate: (milestones: Milestone[], progressPercent: number) => void
}

function MilestonesTab({ milestones, projectId, canEdit, onUpdate }: MilestonesTabProps) {
  const [localMilestones, setLocalMilestones] = useState(milestones)
  const [showAdd, setShowAdd] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [adding, setAdding] = useState(false)
  const [toggling, setToggling] = useState<string | null>(null)

  const completed = localMilestones.filter((m) => m.isCompleted).length

  const handleToggle = async (milestone: Milestone) => {
    setToggling(milestone.id)
    try {
      const res = await fetch(`/api/milestones/${milestone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted: !milestone.isCompleted }),
      })
      if (!res.ok) return
      const data = await res.json()
      const updated = localMilestones.map((m) =>
        m.id === milestone.id ? data.milestone : m
      )
      setLocalMilestones(updated)
      onUpdate(updated, data.progressPercent)
    } finally {
      setToggling(null)
    }
  }

  const handleAdd = async () => {
    if (!newTitle.trim()) return
    setAdding(true)
    try {
      const res = await fetch("/api/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title: newTitle.trim(),
          orderIndex: localMilestones.length,
        }),
      })
      if (!res.ok) return
      const milestone = await res.json()
      const updated = [...localMilestones, milestone]
      setLocalMilestones(updated)
      const progressPercent = updated.length === 0 ? 0 :
        Math.round(updated.filter(m => m.isCompleted).length / updated.length * 100)
      onUpdate(updated, progressPercent)
      setNewTitle("")
      setShowAdd(false)
    } finally {
      setAdding(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/milestones/${id}`, { method: "DELETE" })
      if (!res.ok) return
      const data = await res.json()
      const updated = localMilestones.filter((m) => m.id !== id)
      setLocalMilestones(updated)
      onUpdate(updated, data.progressPercent)
    } catch {}
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#64748b]">
          {completed} of {localMilestones.length} completed
        </p>
        {canEdit && (
          <div className="flex items-center gap-2">
            <MilestoneTemplatePicker
              existingTitles={localMilestones.map((m) => m.title)}
              onAdd={async (titles) => {
                const results = await Promise.all(
                  titles.map((title, i) =>
                    fetch("/api/milestones", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        projectId,
                        title,
                        orderIndex: localMilestones.length + i,
                      }),
                    }).then((r) => r.json())
                  )
                )
                const updated = [...localMilestones, ...results]
                setLocalMilestones(updated)
                const progressPercent =
                  updated.length === 0
                    ? 0
                    : Math.round(
                        (updated.filter((m) => m.isCompleted).length /
                          updated.length) *
                          100
                      )
                onUpdate(updated, progressPercent)
              }}
            />
            <Button variant="secondary" size="sm" onClick={() => setShowAdd(true)}>
              <RiAddLine size={14} />
              Add Milestone
            </Button>
          </div>
        )}
      </div>

      {localMilestones.length === 0 ? (
        <EmptyState
          icon={RiCheckboxCircleLine}
          title="No milestones yet"
          description="Add milestones to track progress on this project."
        />
      ) : (
        <div className="bg-white border border-[#e2e8f0] rounded-xl divide-y divide-[#f1f5f9]">
          {localMilestones.map((milestone) => (
            <div key={milestone.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 group">
              <button
                onClick={() => canEdit && handleToggle(milestone)}
                disabled={!canEdit || toggling === milestone.id}
                className={cn(
                  "shrink-0 transition-colors",
                  canEdit ? "cursor-pointer" : "cursor-default",
                  milestone.isCompleted
                    ? "text-emerald-500"
                    : "text-[#cbd5e1] hover:text-[#0a1628]"
                )}
              >
                {milestone.isCompleted
                  ? <RiCheckboxCircleLine size={20} />
                  : <RiCheckboxBlankCircleLine size={20} />}
              </button>

              <span className={cn(
                "flex-1 text-sm",
                milestone.isCompleted ? "line-through text-[#94a3b8]" : "text-[#0f172a]"
              )}>
                {milestone.title}
              </span>

              {milestone.completedAt && (
                <span className="text-xs text-[#94a3b8] hidden sm:inline">
                  {formatDate(milestone.completedAt)}
                </span>
              )}

              {canEdit && (
                <button
                  onClick={() => handleDelete(milestone.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-[#94a3b8] hover:text-red-500 transition-all"
                >
                  <RiDeleteBinLine size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showAdd}
        onClose={() => { setShowAdd(false); setNewTitle("") }}
        title="Add Milestone"
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Milestone title"
            placeholder="e.g. Hardware delivery confirmed"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleAdd() }}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button size="sm" onClick={handleAdd} loading={adding}>Add</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Updates tab
// ---------------------------------------------------------------------------

type UpdateWithAuthor = ProjectUpdate & {
  author: Pick<User, "id" | "name" | "image">
}

type UpdatesTabProps = {
  updates: UpdateWithAuthor[]
  projectId: string
  status: string
  canEdit: boolean
  onUpdate: (updates: UpdateWithAuthor[]) => void
}

function UpdatesTab({ updates, projectId, status, canEdit, onUpdate }: UpdatesTabProps) {
  const [localUpdates, setLocalUpdates] = useState(updates)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [progressNotes, setProgressNotes] = useState("")
  const [priorityNotes, setPriorityNotes] = useState("")
  const [risksNotes, setRisksNotes] = useState("")
  const [updateDate, setUpdateDate] = useState(new Date().toISOString().split("T")[0])
  const [statusSnapshot, setStatusSnapshot] = useState(status)

  const statusOptions = [
    { value: "ON_TRACK", label: "On Track" },
    { value: "AT_RISK", label: "At Risk" },
    { value: "DELAYED", label: "Delayed" },
    { value: "COMPLETED", label: "Completed" },
    { value: "AWAITING_HARDWARE", label: "Awaiting Hardware" },
  ]

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const res = await fetch("/api/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, updateDate, progressNotes, priorityNotes, risksNotes, statusSnapshot }),
      })
      if (!res.ok) return
      const update = await res.json()
      const updated = [update, ...localUpdates]
      setLocalUpdates(updated)
      onUpdate(updated)
      setShowModal(false)
      setProgressNotes("")
      setPriorityNotes("")
      setRisksNotes("")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        {canEdit && (
          <Button variant="secondary" size="sm" onClick={() => setShowModal(true)}>
            <RiAddLine size={14} />
            Log Update
          </Button>
        )}
      </div>

      {localUpdates.length === 0 ? (
        <EmptyState
          icon={RiTimeLine}
          title="No updates yet"
          description="Log a progress update to start the project timeline."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {localUpdates.map((update) => (
            <div key={update.id} className="bg-white border border-[#e2e8f0] rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#0f172a]">
                    {update.author.name ?? "Unknown"}
                  </span>
                  {update.source === "AI_MINUTES" && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#1a3560] bg-[#e8edf5] px-2 py-0.5 rounded-full">
                      <RiRobotLine size={11} />
                      AI
                    </span>
                  )}
                </div>
                <span className="text-xs text-[#94a3b8]">{formatDate(update.updateDate)}</span>
              </div>
              <div className="flex flex-col gap-2">
                {update.progressNotes && (
                  <div>
                    <p className="text-xs font-medium text-[#64748b] uppercase tracking-wide mb-1">Progress</p>
                    <p className="text-sm text-[#0f172a]">{update.progressNotes}</p>
                  </div>
                )}
                {update.priorityNotes && (
                  <div>
                    <p className="text-xs font-medium text-[#64748b] uppercase tracking-wide mb-1">Priorities</p>
                    <p className="text-sm text-[#0f172a]">{update.priorityNotes}</p>
                  </div>
                )}
                {update.risksNotes && (
                  <div>
                    <p className="text-xs font-medium text-[#64748b] uppercase tracking-wide mb-1">Risks / Blockers</p>
                    <p className="text-sm text-[#0f172a]">{update.risksNotes}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Log Progress Update" size="lg">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Update Date" type="date" value={updateDate} onChange={(e) => setUpdateDate(e.target.value)} />
            <Select label="Current Status" options={statusOptions} value={statusSnapshot} onChange={(e) => setStatusSnapshot(e.target.value)} />
          </div>
          <Textarea label="Progress Notes" placeholder="What progress was made this period?" value={progressNotes} onChange={(e) => setProgressNotes(e.target.value)} rows={3} />
          <Textarea label="Priorities" placeholder="What are the current priorities?" value={priorityNotes} onChange={(e) => setPriorityNotes(e.target.value)} rows={3} />
          <Textarea label="Risks / Blockers" placeholder="Any risks or blockers to flag?" value={risksNotes} onChange={(e) => setRisksNotes(e.target.value)} rows={3} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button size="sm" onClick={handleSubmit} loading={submitting}>Save Update</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Risks tab
// ---------------------------------------------------------------------------

type RiskWithOwner = Risk & {
  owner: Pick<User, "id" | "name"> | null
}

type RisksTabProps = {
  risks: RiskWithOwner[]
  projectId: string
  users: SafeUser[]
  canEdit: boolean
  onUpdate: (risks: RiskWithOwner[]) => void
}

function RisksTab({ risks, projectId, users, canEdit, onUpdate }: RisksTabProps) {
  const [localRisks, setLocalRisks] = useState(risks)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanResult, setScanResult] = useState<string | null>(null)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [severity, setSeverity] = useState("MEDIUM")
  const [riskOwnerId, setRiskOwnerId] = useState("")

  const severityOptions = [
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "CRITICAL", label: "Critical" },
  ]

  const userOptions = [
    { value: "", label: "Unassigned" },
    ...users.map((u) => ({ value: u.id, label: u.name ?? u.email ?? u.id })),
  ]

  const handleAdd = async () => {
    if (!title.trim()) return
    setSubmitting(true)
    try {
      const res = await fetch("/api/risks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title: title.trim(),
          description: description.trim() || undefined,
          severity,
          ownerId: riskOwnerId || undefined,
        }),
      })
      if (!res.ok) return
      const risk = await res.json()
      const updated = [risk, ...localRisks]
      setLocalRisks(updated)
      onUpdate(updated)
      setShowModal(false)
      setTitle("")
      setDescription("")
      setSeverity("MEDIUM")
      setRiskOwnerId("")
    } finally {
      setSubmitting(false)
    }
  }

  const handleScan = async () => {
    setScanning(true)
    setScanResult(null)
    try {
      const res = await fetch("/api/ai/risks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      })
      const data = await res.json()
      if (!res.ok) {
        setScanResult("Scan failed. Please try again.")
        return
      }
      if (data.risks && data.risks.length > 0) {
        const newRisks = data.risks.map((r: RiskWithOwner) => ({
          ...r,
          owner: null,
          aiDetected: true,
          status: "OPEN",
        }))
        const updated = [...newRisks, ...localRisks]
        setLocalRisks(updated)
        onUpdate(updated)
        setScanResult(`${data.risks.length} new risk${data.risks.length !== 1 ? "s" : ""} detected and added to the register.`)
      } else {
        setScanResult("No additional risks detected. The project looks good.")
      }
    } catch {
      setScanResult("Something went wrong. Please try again.")
    } finally {
      setScanning(false)
    }
  }

  const handleStatusChange = async (risk: RiskWithOwner, newStatus: string) => {
    try {
      const res = await fetch(`/api/risks/${risk.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) return
      const updated = await res.json()
      const next = localRisks.map((r) => (r.id === risk.id ? updated : r))
      setLocalRisks(next)
      onUpdate(next)

      // Revalidate the dashboard so risk counts update immediately.
      await fetch("/api/revalidate", { method: "POST" })
    } catch {}
  }

  const open = localRisks.filter((r) => r.status !== "RESOLVED")
  const resolved = localRisks.filter((r) => r.status === "RESOLVED")

  const severityLabel: Record<string, string> = {
    LOW: "Low", MEDIUM: "Medium", HIGH: "High", CRITICAL: "Critical",
  }

  const statusLabel: Record<string, string> = {
    OPEN: "Open", IN_PROGRESS: "In Progress", RESOLVED: "Resolved",
  }

  const statusOptions = [
    { value: "OPEN", label: "Open" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "RESOLVED", label: "Resolved" },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {scanResult && (
          <p className={cn(
            "text-sm px-3 py-2 rounded-lg border flex-1",
            scanResult.includes("No additional")
              ? "text-emerald-700 bg-emerald-50 border-emerald-200"
              : scanResult.includes("failed") || scanResult.includes("wrong")
              ? "text-red-600 bg-red-50 border-red-200"
              : "text-[#1a3560] bg-[#e8edf5] border-[#c5d0e0]"
          )}>
            {scanResult}
          </p>
        )}
        <div className="flex items-center gap-2 ml-auto">
          {canEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleScan}
              loading={scanning}
              className="text-[#1a3560]"
            >
              <RiRobotLine size={14} />
              Scan for Risks
            </Button>
          )}
          {canEdit && (
            <Button variant="secondary" size="sm" onClick={() => setShowModal(true)}>
              <RiAddLine size={14} />
              Add Risk
            </Button>
          )}
        </div>
      </div>

      {localRisks.length === 0 ? (
        <EmptyState
          icon={RiAlertLine}
          title="No risks logged"
          description="Add risks manually or use AI to scan for potential issues."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {open.length > 0 && (
            <div className="bg-white border border-[#e2e8f0] rounded-xl divide-y divide-[#f1f5f9]">
              {open.map((risk) => (
                <div key={risk.id} className="p-4 sm:p-5 flex items-start gap-3 sm:gap-4">
                  <div className="flex-1 flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-[#0f172a]">{risk.title}</span>
                      <Badge
                        label={severityLabel[risk.severity]}
                        className={getRiskSeverityClasses(risk.severity)}
                      />
                      {risk.aiDetected && (
                        <span className="inline-flex items-center gap-1 text-xs text-[#1a3560] bg-[#e8edf5] px-2 py-0.5 rounded-full">
                          <RiRobotLine size={11} />
                          AI
                        </span>
                      )}
                    </div>
                    {risk.description && (
                      <p className="text-sm text-[#64748b]">{risk.description}</p>
                    )}
                    <p className="text-xs text-[#94a3b8]">
                      Owner: {risk.owner?.name ?? "Unassigned"}
                    </p>
                  </div>

                  {canEdit ? (
                    <select
                      value={risk.status}
                      onChange={(e) => handleStatusChange(risk, e.target.value)}
                      className="text-xs border border-[#e2e8f0] rounded-lg px-2 py-1.5 bg-white text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#1a3560] cursor-pointer shrink-0"
                    >
                      {statusOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-xs text-[#64748b] shrink-0">{statusLabel[risk.status]}</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {resolved.length > 0 && (
            <div>
              <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide mb-2">
                Resolved ({resolved.length})
              </p>
              <div className="bg-white border border-[#e2e8f0] rounded-xl divide-y divide-[#f1f5f9] opacity-60">
                {resolved.map((risk) => (
                  <div key={risk.id} className="p-4 sm:p-5 flex items-center gap-3">
                    <span className="text-sm line-through text-[#94a3b8] flex-1">{risk.title}</span>
                    <span className="text-xs text-[#94a3b8] shrink-0">
                      {risk.resolvedAt ? formatDate(risk.resolvedAt) : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Risk" size="md">
        <div className="flex flex-col gap-4">
          <Input
            label="Risk title"
            placeholder="e.g. Hardware delivery delayed"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            label="Description"
            placeholder="Describe the risk and its potential impact..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            hint="Optional"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Severity" options={severityOptions} value={severity} onChange={(e) => setSeverity(e.target.value)} />
            <Select label="Assign to" options={userOptions} value={riskOwnerId} onChange={(e) => setRiskOwnerId(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button size="sm" onClick={handleAdd} loading={submitting}>Add Risk</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Meeting Minutes tab
// ---------------------------------------------------------------------------

type MinutesWithAuthor = MeetingMinutes & {
  author: Pick<User, "id" | "name" | "image">
}

type MinutesTabProps = {
  minutes: MinutesWithAuthor[]
  projectId: string
  canEdit: boolean
}

function MinutesTab({ minutes, projectId, canEdit }: MinutesTabProps) {
  const [localMinutes, setLocalMinutes] = useState(minutes)
  const [showModal, setShowModal] = useState(false)
  const [rawNotes, setRawNotes] = useState("")
  const [meetingDate, setMeetingDate] = useState(new Date().toISOString().split("T")[0])
  const [submitting, setSubmitting] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (!rawNotes.trim()) return
    setSubmitting(true)
    try {
      const res = await fetch("/api/minutes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, meetingDate, rawNotes }),
      })
      if (!res.ok) return
      const entry = await res.json()
      setLocalMinutes((prev) => [entry, ...prev])
      setShowModal(false)
      setRawNotes("")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        {canEdit && (
          <Button variant="secondary" size="sm" onClick={() => setShowModal(true)}>
            <RiAddLine size={14} />
            Add Minutes
          </Button>
        )}
      </div>

      {localMinutes.length === 0 ? (
        <EmptyState
          icon={RiFileTextLine}
          title="No meeting minutes yet"
          description="Paste meeting notes or a transcript — AI will extract action items and risks automatically."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {localMinutes.map((entry) => (
            <div key={entry.id} className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
              <button
                className="w-full px-4 sm:px-5 py-4 flex items-center justify-between text-left hover:bg-[#f8fafc] transition-colors gap-3"
                onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <p className="text-sm font-medium text-[#0f172a]">
                    Meeting — {formatDate(entry.meetingDate)}
                  </p>
                  <p className="text-xs text-[#64748b]">
                    {entry.author.name} · {formatDate(entry.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  {entry.appliedToProject && (
                    <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      Applied
                    </span>
                  )}
                  {entry.aiSummary && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#1a3560] bg-[#e8edf5] px-2 py-0.5 rounded-full">
                      <RiRobotLine size={11} />
                      AI
                    </span>
                  )}
                </div>
              </button>

              {expanded === entry.id && (
                <div className="px-4 sm:px-5 pb-5 border-t border-[#f1f5f9] pt-4 flex flex-col gap-4">
                  {entry.aiSummary && (
                    <div>
                      <p className="text-xs font-medium text-[#64748b] uppercase tracking-wide mb-1.5">
                        AI Summary
                      </p>
                      <p className="text-sm text-[#0f172a]">{entry.aiSummary}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-medium text-[#64748b] uppercase tracking-wide mb-1.5">
                      Raw Notes
                    </p>
                    <p className="text-sm text-[#64748b] whitespace-pre-wrap">{entry.rawNotes}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Meeting Minutes" size="xl">
        <div className="flex flex-col gap-4">
          <Input
            label="Meeting Date"
            type="date"
            value={meetingDate}
            onChange={(e) => setMeetingDate(e.target.value)}
          />
          <Textarea
            label="Notes / Transcript"
            placeholder="Paste your meeting transcript, Teams/Zoom notes, or handwritten notes here. AI will extract action items, risks, and progress updates automatically."
            value={rawNotes}
            onChange={(e) => setRawNotes(e.target.value)}
            rows={10}
          />
          <p className="text-xs text-[#94a3b8]">AI processing runs automatically after submission.</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button size="sm" onClick={handleSubmit} loading={submitting}>
              Submit & Process
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}