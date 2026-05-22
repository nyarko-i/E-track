import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type Params = { params: Promise<{ id: string }> }

// GET /api/projects/:id — returns a single project with all relations.
export async function GET(_req: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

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

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    return NextResponse.json(project)
  } catch (error) {
    console.error("GET /api/projects/:id error:", error)
    return NextResponse.json(
      { error: "Failed to fetch project" },
      { status: 500 }
    )
  }
}

// PATCH /api/projects/:id — updates project fields.
// ADMIN can update any project. DELIVERY_OWNER can only update their own.
export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const { id } = await params

    const project = await prisma.project.findUnique({
      where: { id },
      select: { ownerId: true },
    })

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const isAdmin = session.user.role === "ADMIN"
    const isOwner = project.ownerId === session.user.id

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.clientName && { clientName: body.clientName }),
        ...(body.ownerId && { ownerId: body.ownerId }),
        ...(body.priority && { priority: body.priority }),
        ...(body.status && { status: body.status }),
        ...(body.startDate && { startDate: new Date(body.startDate) }),
        ...(body.endDate !== undefined && {
          endDate: body.endDate ? new Date(body.endDate) : null,
        }),
        ...(body.progressPercent !== undefined && {
          progressPercent: body.progressPercent,
        }),
        ...(body.isArchived !== undefined && {
          isArchived: body.isArchived,
        }),
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("PATCH /api/projects/:id error:", error)
    return NextResponse.json(
      { error: "Failed to update project" },
      { status: 500 }
    )
  }
}

// DELETE /api/projects/:id — hard delete. Restricted to ADMIN only.
export async function DELETE(_req: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { id } = await params

    await prisma.project.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE /api/projects/:id error:", error)
    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    )
  }
}