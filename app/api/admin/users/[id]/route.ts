import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Role } from "@/prisma/generated/prisma"

type Params = { params: Promise<{ id: string }> }

// PATCH /api/admin/users/:id — updates a user's role.
// Restricted to ADMIN only. An admin cannot demote themselves.
export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { id } = await params

    // Prevent self-demotion.
    if (id === session.user.id) {
      return NextResponse.json(
        { error: "You cannot change your own role." },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { role } = body

    const validRoles: Role[] = ["ADMIN", "DELIVERY_OWNER", "VIEWER"]
    if (!role || !validRoles.includes(role)) {
      return NextResponse.json(
        { error: "Invalid role value" },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("PATCH /api/admin/users/:id error:", error)
    return NextResponse.json(
      { error: "Failed to update user role" },
      { status: 500 }
    )
  }
}