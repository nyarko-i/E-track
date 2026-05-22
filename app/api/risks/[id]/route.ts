import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type Params = { params: Promise<{ id: string }> }

// PATCH /api/risks/:id — updates risk status or severity.
export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const risk = await prisma.risk.findUnique({
      where: { id },
      include: { project: { select: { ownerId: true } } },
    })

    if (!risk) {
      return NextResponse.json({ error: "Risk not found" }, { status: 404 })
    }

    const isAdmin = session.user.role === "ADMIN"
    const isOwner = risk.project.ownerId === session.user.id

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const updated = await prisma.risk.update({
      where: { id },
      data: {
        ...(body.status && { status: body.status }),
        ...(body.severity && { severity: body.severity }),
        ...(body.title && { title: body.title }),
        ...(body.description !== undefined && {
          description: body.description,
        }),
        ...(body.ownerId !== undefined && { ownerId: body.ownerId }),
        ...(body.status === "RESOLVED" && { resolvedAt: new Date() }),
      },
      include: {
        owner: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("PATCH /api/risks/:id error:", error)
    return NextResponse.json(
      { error: "Failed to update risk" },
      { status: 500 }
    )
  }
}