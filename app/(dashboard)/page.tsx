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
  const projectsWithStatus = await Promise.all(
    projects.map(async (project) => {
      const openHighRisks = await prisma.risk.count({
        where: {
          projectId: project.id,
          status: { not: "RESOLVED" },
          severity: { in: ["HIGH", "CRITICAL"] },
        },
      })

      const calculatedStatus = calculateProjectStatus(
        project.endDate,
        project.progressPercent,
        openHighRisks > 0
      )

      // Persist the calculated status if it has changed.
      if (calculatedStatus !== project.status) {
        await prisma.project.update({
          where: { id: project.id },
          data: { status: calculatedStatus },
        })
        return { ...project, status: calculatedStatus }
      }

      return project
    })
  )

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#0f172a]">Dashboard</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            Live overview of all active IT deployment projects.
          </p>
        </div>
        {canCreateProject && (
          <Link href="/projects/new">
            <Button size="md">
              <RiAddLine size={16} />
              New Project
            </Button>
          </Link>
        )}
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