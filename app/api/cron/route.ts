import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET /api/cron — lightweight ping that keeps the Supabase free-tier project active.
// Called automatically by Vercel Cron every 5 days (configured in vercel.json).
// This prevents Supabase from pausing the project due to inactivity.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization")

  // Validates the cron secret to prevent unauthorised external calls.
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
  }

  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Cron keep-alive error:", error)
    return NextResponse.json({ error: "Ping failed" }, { status: 500 })
  }
}