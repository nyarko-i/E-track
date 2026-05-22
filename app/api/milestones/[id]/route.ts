import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type Params = { params: Promise<{ id: string }> }

// PATCH /api/milestones/:id — toggles milestone completion.
// Automatically recalculates project progress percentage after each toggle.
export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: {
        project: { select: { ownerId: true, id: true } },
      },
    })

    if (!milestone) {
      return NextResponse.json(
        { error: "Milestone not found" },
        { status: 404 }
      )
    }

    const isAdmin = session.user.role === "ADMIN"
    const isOwner = milestone.project.ownerId === session.user.id

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const updated = await prisma.milestone.update({
      where: { id },
      data: {
        isCompleted: body.isCompleted,
        completedAt: body.isCompleted ? new Date() : null,
      },
    })

    // Recalculate project progress from milestone completion ratio.
    const allMilestones = await prisma.milestone.findMany({
      where: { projectId: milestone.project.id },
      select: { isCompleted: true },
    })

    const total = allMilestones.length
    const completed = allMilestones.filter((m) => m.isCompleted).length
    const progressPercent =
      total === 0 ? 0 : Math.round((completed / total) * 100)

    await prisma.project.update({
      where: { id: milestone.project.id },
      data: { progressPercent },
    })

    return NextResponse.json({ milestone: updated, progressPercent })
  } catch (error) {
    console.error("PATCH /api/milestones/:id error:", error)
    return NextResponse.json(
      { error: "Failed to update milestone" },
      { status: 500 }
    )
  }
}

// DELETE /api/milestones/:id — removes a milestone and recalculates progress.
export async function DELETE(_req: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const { id } = await params

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: {
        project: { select: { ownerId: true, id: true } },
      },
    })

    if (!milestone) {
      return NextResponse.json(
        { error: "Milestone not found" },
        { status: 404 }
      )
    }

    const isAdmin = session.user.role === "ADMIN"
    const isOwner = milestone.project.ownerId === session.user.id

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await prisma.milestone.delete({ where: { id } })

    // Recalculate progress after deletion.
    const remaining = await prisma.milestone.findMany({
      where: { projectId: milestone.project.id },
      select: { isCompleted: true },
    })

    const total = remaining.length
    const completed = remaining.filter((m) => m.isCompleted).length
    const progressPercent =
      total === 0 ? 0 : Math.round((completed / total) * 100)

    await prisma.project.update({
      where: { id: milestone.project.id },
      data: { progressPercent },
    })

    return NextResponse.json({ success: true, progressPercent })
  } catch (error) {
    console.error("DELETE /api/milestones/:id error:", error)
    return NextResponse.json(
      { error: "Failed to delete milestone" },
      { status: 500 }
    )
  }
}