import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateText } from "@/lib/gemini"
import { aiRatelimit } from "@/lib/rate-limit"

// POST /api/ai/report — generates a formatted weekly status report
// across one or more projects and saves it to the reports archive.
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
    const { projectIds, reportType } = body

    if (!projectIds || !Array.isArray(projectIds) || projectIds.length === 0) {
      return NextResponse.json(
        { error: "projectIds must be a non-empty array" },
        { status: 400 }
      )
    }

    const validTypes = ["WEEKLY_SUMMARY", "PROJECT_SNAPSHOT", "RISK_REPORT"]
    if (!reportType || !validTypes.includes(reportType)) {
      return NextResponse.json(
        { error: "Invalid reportType" },
        { status: 400 }
      )
    }

    const projects = await prisma.project.findMany({
      where: { id: { in: projectIds } },
      include: {
        owner: { select: { name: true } },
        milestones: true,
        updates: {
          orderBy: { updateDate: "desc" },
          take: 3,
        },
        risks: {
          where: { status: { not: "RESOLVED" } },
        },
      },
    })

    if (projects.length === 0) {
      return NextResponse.json(
        { error: "No projects found" },
        { status: 404 }
      )
    }

    // Build a structured summary of each project for the prompt.
    const projectSummaries = projects.map((p) => {
      const completed = p.milestones.filter((m) => m.isCompleted).length
      const total = p.milestones.length
      const recentNotes = p.updates
        .map((u) => u.progressNotes)
        .filter(Boolean)
        .join(" | ")
      const riskList = p.risks.map((r) => `${r.severity}: ${r.title}`).join(", ")

      return `
Project: ${p.clientName} — ${p.name} (${p.doNumber})
Owner: ${p.owner.name ?? "Unassigned"}
Status: ${p.status} | Priority: ${p.priority}
Progress: ${p.progressPercent}% (${completed}/${total} milestones)
End date: ${p.endDate ? p.endDate.toISOString().split("T")[0] : "Not set"}
Recent notes: ${recentNotes || "None"}
Open risks: ${riskList || "None"}
`
    })

    const reportTypeLabel: Record<string, string> = {
      WEEKLY_SUMMARY: "Weekly Status Summary",
      PROJECT_SNAPSHOT: "Project Snapshot",
      RISK_REPORT: "Risk Report",
    }

    const today = new Date().toISOString().split("T")[0]

    const prompt = `
You are a senior IT project manager writing a professional internal status report.

Report type: ${reportTypeLabel[reportType]}
Date: ${today}
Projects covered: ${projects.length}

${projectSummaries.join("\n---\n")}

Write a professional ${reportTypeLabel[reportType]} covering all projects above.

Structure the report with:
1. Executive Summary (2-3 sentences overall health)
2. Project-by-project breakdown (status, progress, key concerns)
3. Open Risks Summary (consolidated list of critical/high risks)
4. Recommended Actions (what needs attention this week)

Write in professional prose. Use clear headings. Be specific and factual.
Do not add fictional information. Base everything on the data provided.
`

    const content = await generateText(prompt)

    // Save the report to the archive.
    const report = await prisma.report.create({
      data: {
        title: `${reportTypeLabel[reportType]} — ${today}`,
        generatedBy: session.user.id,
        reportType,
        content,
        projects: {
          create: projects.map((p) => ({ projectId: p.id })),
        },
      },
      include: {
        generator: { select: { id: true, name: true } },
        projects: {
          include: {
            project: { select: { id: true, name: true, clientName: true } },
          },
        },
      },
    })

    return NextResponse.json(report, { status: 201 })
  } catch (error) {
    console.error("POST /api/ai/report error:", error)
    return NextResponse.json(
      { error: "Failed to generate report" },
      { status: 500 }
    )
  }
}