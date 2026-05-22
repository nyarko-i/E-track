import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateText } from "@/lib/gemini"

// POST /api/ai/summary — generates a plain-English project summary
// from live project data. Available to all authenticated users.
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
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
          take: 5,
        },
        risks: {
          where: { status: { not: "RESOLVED" } },
        },
      },
    })

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const completedMilestones = project.milestones.filter(
      (m) => m.isCompleted
    ).length
    const totalMilestones = project.milestones.length

    const recentUpdates = project.updates
      .map(
        (u) =>
          `- ${u.updateDate.toISOString().split("T")[0]}: ${u.progressNotes ?? ""} ${u.priorityNotes ?? ""}`
      )
      .join("\n")

    const openRisks = project.risks
      .map((r) => `- [${r.severity}] ${r.title}: ${r.description ?? ""}`)
      .join("\n")

    const prompt = `
You are a professional IT project manager writing a concise status summary.

Project details:
- Client: ${project.clientName}
- Project: ${project.name}
- DO Number: ${project.doNumber}
- Status: ${project.status}
- Priority: ${project.priority}
- Progress: ${project.progressPercent}%
- Milestones: ${completedMilestones} of ${totalMilestones} completed
- Start date: ${project.startDate.toISOString().split("T")[0]}
- End date: ${project.endDate ? project.endDate.toISOString().split("T")[0] : "Not set"}

Recent updates:
${recentUpdates || "No updates logged yet."}

Open risks:
${openRisks || "No open risks."}

Write a 3-5 sentence professional summary of where this project stands. 
Be direct and factual. Mention progress, any concerns, and the overall health.
Do not use bullet points. Write in plain prose.
`

    const summary = await generateText(prompt)

    return NextResponse.json({ summary })
  } catch (error) {
    console.error("POST /api/ai/summary error:", error)
    return NextResponse.json(
      { error: "Failed to generate summary" },
      { status: 500 }
    )
  }
}