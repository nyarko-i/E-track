import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { CreateRiskInput } from "@/types"

// POST /api/risks — creates a new risk on a project.
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const body: CreateRiskInput = await request.json()
    const { projectId, title, description, severity, ownerId } = body

    if (!projectId || !title || !severity) {
      return NextResponse.json(
        { error: "projectId, title, and severity are required" },
        { status: 400 }
      )
    }

    const validSeverities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    if (!validSeverities.includes(severity)) {
      return NextResponse.json({ error: "Invalid severity value" }, { status: 400 })
    }

    if (typeof title !== "string" || title.trim().length === 0) {
      return NextResponse.json({ error: "title must be a non-empty string" }, { status: 400 })
    }

    const safeTitle = title.trim().slice(0, 200)
    const safeDescription = description ? String(description).trim().slice(0, 2000) : undefined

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

    const risk = await prisma.risk.create({
      data: {
        projectId,
        title: safeTitle,
        description: safeDescription,
        severity,
        ownerId: ownerId ?? null,
        aiDetected: false,
      },
      include: {
        owner: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(risk, { status: 201 })
  } catch (error) {
    console.error("POST /api/risks error:", error)
    return NextResponse.json(
      { error: "Failed to create risk" },
      { status: 500 }
    )
  }
}