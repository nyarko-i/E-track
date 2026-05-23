import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ProjectTable } from "@/components/dashboard/project-table"
import { Button } from "@/components/ui/button"
import { RiAddLine } from "react-icons/ri"
import Link from "next/link"

export const metadata = {
  title: "Projects",
}

export default async function ProjectsPage() {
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

  const canCreate =
    session.user.role === "ADMIN" ||
    session.user.role === "DELIVERY_OWNER"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#0f172a]">Projects</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            All active IT deployment projects.
          </p>
        </div>
        {canCreate && (
          <Link href="/projects/new">
            <Button size="md">
              <RiAddLine size={16} />
              New Project
            </Button>
          </Link>
        )}
      </div>
      <ProjectTable projects={projects} />
    </div>
  )
}