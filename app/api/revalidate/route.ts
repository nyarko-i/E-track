import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"

// POST /api/revalidate — clears the Next.js cache for the dashboard and projects.
// Called after any mutation that affects the dashboard stats or project cards.
export async function POST() {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    revalidatePath("/")
    revalidatePath("/projects")

    return NextResponse.json({ revalidated: true })
  } catch (error) {
    console.error("Revalidate error:", error)
    return NextResponse.json({ error: "Failed to revalidate" }, { status: 500 })
  }
}