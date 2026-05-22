import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { CreateUpdateInput } from "@/types"

// POST /api/updates — logs a manual progress update on a project.
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const body: CreateUpdateInput = await request.json()
    const {
      projectId,
      updateDate,
      progressNotes,
      priorityNotes,
      risksNotes,
      statusSnapshot,
    } = body

    if (!projectId || !updateDate || !statusSnapshot) {
      return NextResponse.json(
        { error: "projectId, updateDate, and statusSnapshot are required" },
        { status: 400 }
      )
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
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

    const update = await prisma.projectUpdate.create({
      data: {
        projectId,
        authorId: session.user.id,
        updateDate: new Date(updateDate),
        progressNotes,
        priorityNotes,
        risksNotes,
        statusSnapshot,
        source: "MANUAL",
      },
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
      },
    })

    // Touch the project updatedAt so stale detection resets.
    await prisma.project.update({
      where: { id: projectId },
      data: { updatedAt: new Date() },
    })

    return NextResponse.json(update, { status: 201 })
  } catch (error) {
    console.error("POST /api/updates error:", error)
    return NextResponse.json(
      { error: "Failed to log update" },
      { status: 500 }
    )
  }
}