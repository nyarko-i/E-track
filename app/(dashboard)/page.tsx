import { redirect } from "next/navigation"
import Link from "next/link"
import {
  RiFolderLine,
  RiCheckboxCircleLine,
  RiAlertLine,
  RiTimeLine,
  RiAddLine,
} from "react-icons/ri"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { StatCard } from "@/components/dashboard/stat-card"
import { StaleAlert } from "@/components/dashboard/stale-alert"
import { ProjectTable } from "@/components/dashboard/project-table"
import { Button } from "@/components/ui/button"
import { daysSince, calculateProjectStatus } from "@/lib/utils"
import { ExportButton } from "@/components/dashboard/export-button"

export const metadata = {
  title: "Dashboard",
}

// Revalidates the dashboard data every 60 seconds.
export const revalidate = 60

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const projects = await prisma.project.findMany({
    where: { isArchived: false },
    include: {
      owner: {
        select: { id: true, name: true, image: true },
      },
      _count: {
        select: {
          milestones: true,
          risks: { where: { status: { not: "RESOLVED" } } },
          updates: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  })

  // Auto-calculate and sync status for each project.
// Fetch all high/critical open risks in a single query, grouped by project.
  const highRiskCounts = await prisma.risk.groupBy({
    by: ["projectId"],
    where: {
      status: { not: "RESOLVED" },
      severity: { in: ["HIGH", "CRITICAL"] },
    },
    _count: { _all: true },
  })

  const highRiskMap = new Map(
    highRiskCounts.map((r) => [r.projectId, r._count._all])
  )

  // Calculate status for all projects, then batch-update any that have drifted.
  const projectsWithStatus = projects.map((project) => {
    const hasHighRisk = (highRiskMap.get(project.id) ?? 0) > 0
    const calculatedStatus = calculateProjectStatus(
      project.endDate,
      project.progressPercent,
      hasHighRisk
    )
    return { ...project, status: calculatedStatus }
  })

  // Batch update only the projects whose status has changed.
  const drifted = projectsWithStatus.filter(
    (p, i) => p.status !== projects[i].status
  )

  if (drifted.length > 0) {
    await Promise.all(
      drifted.map((p) =>
        prisma.project.update({
          where: { id: p.id },
          data: { status: p.status },
        })
      )
    )
  }

  // Dashboard statistics.
  const stats = {
    total: projectsWithStatus.length,
    active: projectsWithStatus.filter(
      (p) => p.status !== "COMPLETED"
    ).length,
    completed: projectsWithStatus.filter(
      (p) => p.status === "COMPLETED"
    ).length,
    atRisk: projectsWithStatus.filter(
      (p) => p.status === "AT_RISK" || p.status === "DELAYED"
    ).length,
  }

  // Projects that have not had an update in 7 or more days.
  const staleProjects = projectsWithStatus
    .filter((p) => {
      const days = daysSince(new Date(p.updatedAt))
      return days >= 7 && p.status !== "COMPLETED"
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      clientName: p.clientName,
      daysSinceUpdate: daysSince(new Date(p.updatedAt)),
    }))

  const canCreateProject =
    session.user.role === "ADMIN" ||
    session.user.role === "DELIVERY_OWNER"

  return (
    <div className="flex flex-col gap-6">
      {/* Page header */}
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#0f172a]">Dashboard</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            Live overview of all active IT deployment projects.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton />
          {canCreateProject && (
            <Link href="/projects/new">
              <Button size="md">
                <RiAddLine size={16} />
                New Project
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Stale project alerts */}
      <StaleAlert projects={staleProjects} />

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Projects"
          value={stats.total}
          icon={RiFolderLine}
          variant="default"
        />
        <StatCard
          label="Active"
          value={stats.active}
          icon={RiTimeLine}
          variant="default"
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={RiCheckboxCircleLine}
          variant="success"
        />
        <StatCard
          label="At Risk / Delayed"
          value={stats.atRisk}
          icon={RiAlertLine}
          variant={stats.atRisk > 0 ? "danger" : "default"}
        />
      </div>

      {/* Projects table */}
      <ProjectTable projects={projectsWithStatus} />
    </div>
  )
}