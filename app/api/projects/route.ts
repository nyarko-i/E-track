 
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { CreateProjectInput } from "@/types"

// GET /api/projects — returns all non-archived projects with owner and counts.
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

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

    return NextResponse.json(projects)
  } catch (error) {
    console.error("GET /api/projects error:", error)
    return NextResponse.json(
      { error: "Failed to fetch projects" },
      { status: 500 }
    )
  }
}

// POST /api/projects — creates a new project with optional initial milestones.
// Restricted to ADMIN and DELIVERY_OWNER roles.
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    if (
      session.user.role !== "ADMIN" &&
      session.user.role !== "DELIVERY_OWNER"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body: CreateProjectInput = await request.json()

    const { doNumber, name, clientName, ownerId, priority, startDate, endDate, milestones } = body

    if (!doNumber || !name || !clientName || !ownerId || !priority || !startDate) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Validate enum values.
    const validPriorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    if (!validPriorities.includes(priority)) {
      return NextResponse.json({ error: "Invalid priority value" }, { status: 400 })
    }

    // Clamp string lengths.
    const safeName = name.trim().slice(0, 200)
    const safeClientName = clientName.trim().slice(0, 200)
    const safeDoNumber = doNumber.trim().slice(0, 50)

    // Validate milestones is an array.
    if (!Array.isArray(milestones)) {
      return NextResponse.json({ error: "milestones must be an array" }, { status: 400 })
    }

    // Check DO number uniqueness before creating.
    const existing = await prisma.project.findUnique({
      where: { doNumber },
    })

    if (existing) {
      return NextResponse.json(
        { error: "A project with this DO number already exists" },
        { status: 409 }
      )
    }

    const project = await prisma.project.create({
      data: {
        doNumber: safeDoNumber,
        name: safeName,
        clientName: safeClientName,
        ownerId,
        createdById: session.user.id,
        priority,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        milestones: {
          create: milestones
            .filter((m) => m.trim().length > 0)
            .map((title, index) => ({
              title,
              orderIndex: index,
            })),
        },
      },
      include: {
        owner: {
          select: { id: true, name: true, image: true },
        },
        milestones: true,
      },
    })

    return NextResponse.json(project, { status: 201 })
  } catch (error) {
    console.error("POST /api/projects error:", error)
    return NextResponse.json(
      { error: "Failed to create project" },
      { status: 500 }
    )
  }
}