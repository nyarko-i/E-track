import { notFound, redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ProjectDetail } from "@/components/projects/project-detail"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  const project = await prisma.project.findUnique({
    where: { id },
    select: { name: true, clientName: true },
  })
  if (!project) return { title: "Project Not Found" }
  return { title: `${project.clientName} — ${project.name}` }
}

export default async function ProjectDetailPage({ params }: Props) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const { id } = await params

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      owner: {
        select: { id: true, name: true, image: true, email: true },
      },
      createdBy: {
        select: { id: true, name: true },
      },
      milestones: {
        orderBy: { orderIndex: "asc" },
      },
      updates: {
        include: {
          author: {
            select: { id: true, name: true, image: true },
          },
        },
        orderBy: { updateDate: "desc" },
      },
      risks: {
        include: {
          owner: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      minutes: {
        include: {
          author: {
            select: { id: true, name: true, image: true },
          },
        },
        orderBy: { meetingDate: "desc" },
      },
      _count: {
        select: {
          milestones: true,
          risks: true,
          updates: true,
        },
      },
    },
  })

  if (!project) notFound()

  // Fetch all users for the owner/risk assignment dropdowns.
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  })

  const canEdit =
    session.user.role === "ADMIN" ||
    project.ownerId === session.user.id

  return (
    <ProjectDetail
      project={project}
      users={users}
      currentUserId={session.user.id}
      canEdit={canEdit}
    />
  )
}