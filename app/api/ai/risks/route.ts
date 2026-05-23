import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateJSON } from "@/lib/gemini"
import type { RiskSeverity } from "@prisma/client"
import { aiRatelimit } from "@/lib/rate-limit"

type DetectedRisk = {
  title: string
  description: string
  severity: RiskSeverity
}

// POST /api/ai/risks — analyses project data and surfaces risks
// that may not have been logged manually.
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }
    const { success, limit, remaining, reset } = await aiRatelimit.limit(
      session.user.id
    )

    if (!success) {
      return NextResponse.json(
        { error: "Too many requests. Please wait before trying again." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": limit.toString(),
            "X-RateLimit-Remaining": remaining.toString(),
            "X-RateLimit-Reset": reset.toString(),
          },
        }
      )
    }

    const body = await request.json()
    const { projectId } = body

    if (!projectId) {
      return NextResponse.json(
        { error: "projectId is required" },
        { status: 400 }
      )
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        milestones: true,
        updates: {
          orderBy: { updateDate: "desc" },
          take: 10,
        },
        risks: {
          where: { status: { not: "RESOLVED" } },
        },
      },
    })

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const isAdmin = session.user.role === "ADMIN"
    const isOwner = project.ownerId === session.user.id

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const milestonesSummary = project.milestones
      .map(
        (m) =>
          `- ${m.title}: ${m.isCompleted ? "completed" : "pending"}`
      )
      .join("\n")

    const updatesSummary = project.updates
      .map(
        (u) =>
          `- ${u.updateDate.toISOString().split("T")[0]}: ${u.progressNotes ?? ""} ${u.risksNotes ?? ""}`
      )
      .join("\n")

    const existingRisks = project.risks
      .map((r) => `- ${r.title}`)
      .join("\n")

    const daysUntilEnd = project.endDate
      ? Math.ceil(
          (project.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
      : null

    const prompt = `
You are a risk analyst reviewing an IT deployment project.

Project details:
- Client: ${project.clientName}
- Project: ${project.name}
- Status: ${project.status}
- Progress: ${project.progressPercent}%
- Days until deadline: ${daysUntilEnd ?? "No deadline set"}

Milestones:
${milestonesSummary || "No milestones."}

Recent update notes:
${updatesSummary || "No updates logged."}

Already logged risks (do not repeat these):
${existingRisks || "None."}

Analyse the project data and identify up to 5 risks not already logged.
Look for: schedule pressure, low progress vs deadline, stalled milestones, 
repeated blockers in updates, hardware dependencies, and resource gaps.

Return ONLY a valid JSON array — no markdown, no explanation:
[
  {
    "title": "short risk title",
    "description": "1-2 sentence description of the risk and its impact",
    "severity": "LOW | MEDIUM | HIGH | CRITICAL"
  }
]

If no additional risks are found, return an empty array: []
`

    const detected = await generateJSON<DetectedRisk[]>(prompt)

    // Validate the response is an array before saving.
    if (!Array.isArray(detected)) {
      return NextResponse.json({ risks: [] })
    }

    // Save the detected risks to the register marked as AI-detected.
    if (detected.length > 0) {
      await prisma.risk.createMany({
        data: detected.map((r) => ({
          projectId,
          title: r.title,
          description: r.description,
          severity: r.severity,
          aiDetected: true,
          status: "OPEN" as const,
        })),
      })
    }

    return NextResponse.json({ risks: detected })
  } catch (error) {
    console.error("POST /api/ai/risks error:", error)
    return NextResponse.json(
      { error: "Failed to analyse risks" },
      { status: 500 }
    )
  }
}