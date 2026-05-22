import type {
  Project,
  User,
  Milestone,
  ProjectUpdate,
  Risk,
  MeetingMinutes,
  Report,
  ProjectStatus,
  Priority,
  RiskSeverity,
  RiskStatus,
  Role,
  UpdateSource,
} from "@prisma/client"

// Re-export Prisma enums for convenience throughout the app.
export type {
  ProjectStatus,
  Priority,
  RiskSeverity,
  RiskStatus,
  Role,
  UpdateSource,
}

// A project with its owner and key counts — used on the dashboard.
export type ProjectWithOwner = Project & {
  owner: Pick<User, "id" | "name" | "image">
  _count: {
    milestones: number
    risks: number
    updates: number
  }
}

// A project with all its relations — used on the project detail page.
export type ProjectFull = Project & {
  owner: Pick<User, "id" | "name" | "image" | "email">
  createdBy: Pick<User, "id" | "name">
  milestones: Milestone[]
  updates: (ProjectUpdate & {
    author: Pick<User, "id" | "name" | "image">
  })[]
  risks: (Risk & {
    owner: Pick<User, "id" | "name"> | null
  })[]
  minutes: (MeetingMinutes & {
    author: Pick<User, "id" | "name" | "image">
  })[]
  _count: {
    milestones: number
    risks: number
    updates: number
  }
}

// Payload for creating a new project.
export type CreateProjectInput = {
  doNumber: string
  name: string
  clientName: string
  ownerId: string
  priority: Priority
  startDate: string
  endDate?: string
  milestones: string[]
}

// Payload for logging a manual project update.
export type CreateUpdateInput = {
  projectId: string
  updateDate: string
  progressNotes?: string
  priorityNotes?: string
  risksNotes?: string
  statusSnapshot: ProjectStatus
}

// Payload for creating a risk manually.
export type CreateRiskInput = {
  projectId: string
  title: string
  description?: string
  severity: RiskSeverity
  ownerId?: string
}

// The structured output the AI returns after processing meeting minutes.
export type MinutesAIOutput = {
  summary: string
  actionItems: {
    title: string
    owner: string
    dueDate?: string
  }[]
  risksExtracted: {
    title: string
    description: string
    severity: RiskSeverity
  }[]
  progressNotes: string
  priorityNotes: string
}

// A report with its generator details.
export type ReportWithGenerator = Report & {
  generator: Pick<User, "id" | "name">
}

// Dashboard statistics shown in the summary cards.
export type DashboardStats = {
  total: number
  active: number
  completed: number
  atRisk: number
  delayed: number
  staleCount: number
}

// A user with a safe subset of fields for display purposes.
export type SafeUser = Pick<User, "id" | "name" | "email" | "image" | "role">