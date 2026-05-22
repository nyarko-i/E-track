import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ReportsClient } from "@/components/projects/reports-client"

export const metadata = {
  title: "Reports",
}

export default async function ReportsPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      generator: { select: { id: true, name: true } },
      projects: {
        include: {
          project: { select: { id: true, name: true, clientName: true } },
        },
      },
    },
  })

  const projects = await prisma.project.findMany({
    where: { isArchived: false },
    select: { id: true, name: true, clientName: true, doNumber: true },
    orderBy: { clientName: "asc" },
  })

  const canGenerate =
    session.user.role === "ADMIN" ||
    session.user.role === "DELIVERY_OWNER"

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[#0f172a]">Reports</h1>
        <p className="text-sm text-[#64748b] mt-0.5">
          AI-generated status reports and project snapshots.
        </p>
      </div>

      <ReportsClient
        reports={reports}
        projects={projects}
        canGenerate={canGenerate}
      />
    </div>
  )
}