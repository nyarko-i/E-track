import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateJSON } from "@/lib/gemini"
import { aiRatelimit } from "@/lib/rate-limit"
import type { MinutesAIOutput } from "@/types"

// POST /api/minutes — saves raw meeting notes, runs AI extraction,
// and stores the structured output alongside the original notes.
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }

    // Enforce per-user rate limit before any database or AI work.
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
    const { projectId, meetingDate, rawNotes } = body

    if (!projectId || typeof projectId !== "string") {
      return NextResponse.json(
        { error: "projectId is required" },
        { status: 400 }
      )
    }

    if (!meetingDate || typeof meetingDate !== "string") {
      return NextResponse.json(
        { error: "meetingDate is required" },
        { status: 400 }
      )
    }

    if (!rawNotes || typeof rawNotes !== "string" || !rawNotes.trim()) {
      return NextResponse.json(
        { error: "rawNotes is required" },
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

    // Clamp, strip prompt-breaking characters, and normalise line endings.
    const safeNotes = rawNotes
      .trim()
      .slice(0, 8000)
      .replace(/```/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")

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

    // Push extracted risks into the risk register automatically.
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

    // Log a project update automatically from extracted notes.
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

      // Reset the stale project timer.
      await prisma.project.update({
        where: { id: projectId },
        data: { updatedAt: new Date() },
      })
    }

    // Mark minutes as applied if AI produced usable output.
    const wasApplied =
      !!(aiOutput?.progressNotes || aiOutput?.priorityNotes) ||
      !!(aiOutput?.risksExtracted && aiOutput.risksExtracted.length > 0)

    if (wasApplied) {
      await prisma.meetingMinutes.update({
        where: { id: minutes.id },
        data: { appliedToProject: true },
      })
    }

    return NextResponse.json(
      { ...minutes, appliedToProject: wasApplied },
      { status: 201 }
    )
  } catch (error) {
    console.error("POST /api/minutes error:", error)
    return NextResponse.json(
      { error: "Failed to save meeting minutes" },
      { status: 500 }
    )
  }
}