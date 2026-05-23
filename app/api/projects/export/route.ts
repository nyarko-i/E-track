import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/projects/export — returns full project data for Excel export.
// Available to all authenticated users.
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const projects = await prisma.project.findMany({
      where: { isArchived: false },
      include: {
        owner: { select: { name: true } },
        milestones: { orderBy: { orderIndex: "asc" } },
        updates: {
          include: { author: { select: { name: true } } },
          orderBy: { updateDate: "desc" },
        },
        risks: true,
      },
      orderBy: { updatedAt: "desc" },
    })

    return NextResponse.json(projects)
  } catch (error) {
    console.error("GET /api/projects/export error:", error)
    return NextResponse.json(
      { error: "Failed to fetch export data" },
      { status: 500 }
    )
  }
}