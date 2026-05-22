import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateJSON } from "@/lib/gemini"
import type { MinutesAIOutput } from "@/types"

// POST /api/minutes — saves raw meeting notes, runs AI extraction,
// and stores the structured output alongside the original notes.
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    const body = await request.json()
    const { projectId, meetingDate, rawNotes } = body

    if (!projectId || !meetingDate || !rawNotes?.trim()) {
      return NextResponse.json(
        { error: "projectId, meetingDate, and rawNotes are required" },
        { status: 400 }
      )
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { ownerId: true, name: true, clientName: true },
    })

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const isAdmin = session.user.role === "ADMIN"
    const isOwner = project.ownerId === session.user.id

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Clamp raw notes to prevent oversized prompts.
    const safeNotes = rawNotes.trim().slice(0, 8000)

    // Run AI extraction. If Gemini fails we still save the raw notes
    // so the user does not lose their input.
    let aiOutput: MinutesAIOutput | null = null

    try {
      const prompt = `
You are an assistant that extracts structured information from IT project meeting notes.

Project context:
- Client: ${project.clientName}
- Project: ${project.name}

Meeting notes:
"""
${safeNotes}
"""

Return ONLY a valid JSON object with exactly this structure — no markdown, no explanation:
{
  "summary": "2-3 sentence plain-English summary of the meeting",
  "progressNotes": "What progress was reported or discussed",
  "priorityNotes": "What the team identified as priorities or next steps",
  "actionItems": [
    { "title": "action item description", "owner": "person responsible", "dueDate": "YYYY-MM-DD or empty string" }
  ],
  "risksExtracted": [
    { "title": "risk title", "description": "risk description", "severity": "LOW | MEDIUM | HIGH | CRITICAL" }
  ]
}

Rules:
- actionItems and risksExtracted must always be arrays, even if empty.
- severity must be exactly one of: LOW, MEDIUM, HIGH, CRITICAL.
- If information is not present in the notes, use an empty string or empty array.
- Do not invent information not present in the notes.
`
      aiOutput = await generateJSON<MinutesAIOutput>(prompt)
    } catch (aiError) {
      // AI failure is non-fatal — the raw notes are still saved.
      console.error("AI extraction failed for minutes:", aiError)
    }

    // Save the minutes entry with whatever AI output we have.
    const minutes = await prisma.meetingMinutes.create({
      data: {
        projectId,
        authorId: session.user.id,
        meetingDate: new Date(meetingDate),
        rawNotes: safeNotes,
        aiSummary: aiOutput?.summary ?? null,
        actionItems: aiOutput?.actionItems ?? [],
        risksExtracted: aiOutput?.risksExtracted ?? [],
        appliedToProject: false,
      },
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
      },
    })

    // If AI extracted risks, push them into the risk register automatically.
    if (aiOutput?.risksExtracted && aiOutput.risksExtracted.length > 0) {
      await prisma.risk.createMany({
        data: aiOutput.risksExtracted.map((r) => ({
          projectId,
          title: r.title,
          description: r.description,
          severity: r.severity,
          aiDetected: true,
          status: "OPEN" as const,
        })),
      })
    }

    // If AI extracted progress or priority notes, log a project update automatically.
    if (aiOutput?.progressNotes || aiOutput?.priorityNotes) {
      await prisma.projectUpdate.create({
        data: {
          projectId,
          authorId: session.user.id,
          updateDate: new Date(meetingDate),
          progressNotes: aiOutput.progressNotes || null,
          priorityNotes: aiOutput.priorityNotes || null,
          risksNotes:
            aiOutput.risksExtracted.length > 0
              ? aiOutput.risksExtracted.map((r) => r.title).join(", ")
              : null,
          statusSnapshot: "ON_TRACK",
          source: "AI_MINUTES",
        },
      })

      // Touch project updatedAt to reset the stale timer.
      await prisma.project.update({
        where: { id: projectId },
        data: { updatedAt: new Date() },
      })
    }

    // Mark minutes as applied if AI populated both updates and risks.
    if (
      (aiOutput?.progressNotes || aiOutput?.priorityNotes) ||
      (aiOutput?.risksExtracted && aiOutput.risksExtracted.length > 0)
    ) {
      await prisma.meetingMinutes.update({
        where: { id: minutes.id },
        data: { appliedToProject: true },
      })
    }

    return NextResponse.json({ ...minutes, appliedToProject: true }, { status: 201 })
  } catch (error) {
    console.error("POST /api/minutes error:", error)
    return NextResponse.json(
      { error: "Failed to save meeting minutes" },
      { status: 500 }
    )
  }
}