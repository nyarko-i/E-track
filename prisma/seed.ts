/* eslint-disable @typescript-eslint/no-unused-vars */
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import * as dotenv from "dotenv"

dotenv.config()

// Prisma 7 requires a driver adapter passed to the constructor.
// The seed script runs outside of Next.js so it needs explicit setup.
const adapter = new PrismaPg({
  connectionString: process.env.DIRECT_URL!,
})

const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Seeding E-Track database...")

  // Fetch the admin user to use as createdBy for all seeded projects.
  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true },
  })

  if (!admin) {
    throw new Error(
      "No admin user found. Sign in to the app first, then set your role to ADMIN in Supabase, then run this seed."
    )
  }

  // Create placeholder users for the Nutanix delivery owners.
  // These are the external partners who own each project.
  // They will be promoted to DELIVERY_OWNER when they sign in.
  const victor = await prisma.user.upsert({
    where: { email: "victor.omola@nutanix.com" },
    update: {},
    create: {
      email: "victor.omola@nutanix.com",
      name: "Victor Omola",
      role: "DELIVERY_OWNER",
    },
  })

  const eyram = await prisma.user.upsert({
    where: { email: "eyram.tagbor@nutanix.com" },
    update: {},
    create: {
      email: "eyram.tagbor@nutanix.com",
      name: "Eyram Tagbor",
      role: "DELIVERY_OWNER",
    },
  })

  const akwasi = await prisma.user.upsert({
    where: { email: "akwasi.adjei@nutanix.com" },
    update: {},
    create: {
      email: "akwasi.adjei@nutanix.com",
      name: "Akwasi Adjei",
      role: "DELIVERY_OWNER",
    },
  })

  console.log("Delivery owners created.")

  // -------------------------------------------------------------------------
  // Project 1 — Suntrust Bank Nigeria Ltd (COMPLETED)
  // -------------------------------------------------------------------------
  const suntrust = await prisma.project.upsert({
    where: { doNumber: "DO-0047796" },
    update: {},
    create: {
      doNumber: "DO-0047796",
      name: "Nutanix Deployment",
      clientName: "Suntrust Bank Nigeria Ltd",
      ownerId: victor.id,
      createdById: admin.id,
      status: "COMPLETED",
      priority: "HIGH",
      progressPercent: 100,
      startDate: new Date("2025-12-12"),
      endDate: new Date("2026-01-23"),
      milestones: {
        create: [
          { title: "Base Configurations", isCompleted: true, completedAt: new Date("2026-01-07"), orderIndex: 0 },
          { title: "Network Integration", isCompleted: true, completedAt: new Date("2026-01-07"), orderIndex: 1 },
          { title: "Prism Central Deployed", isCompleted: true, completedAt: new Date("2026-01-07"), orderIndex: 2 },
          { title: "Cluster License Applied", isCompleted: true, completedAt: new Date("2026-01-09"), orderIndex: 3 },
          { title: "Cluster As-Built Documentation", isCompleted: true, completedAt: new Date("2026-01-09"), orderIndex: 4 },
          { title: "LCM Updates Complete", isCompleted: true, completedAt: new Date("2026-01-23"), orderIndex: 5 },
          { title: "Knowledge Transfer Complete", isCompleted: true, completedAt: new Date("2026-01-23"), orderIndex: 6 },
        ],
      },
    },
  })

  await prisma.projectUpdate.createMany({
    skipDuplicates: true,
    data: [
      {
        projectId: suntrust.id,
        authorId: admin.id,
        updateDate: new Date("2026-01-07"),
        progressNotes: "Base Configurations Completed. Network Integration Completed. Prism Central Deployed.",
        priorityNotes: "Troubleshooting degraded node",
        risksNotes: "Degraded Node",
        statusSnapshot: "ON_TRACK",
        source: "MANUAL",
      },
      {
        projectId: suntrust.id,
        authorId: admin.id,
        updateDate: new Date("2026-01-09"),
        progressNotes: "Cluster License applied. Cluster As-Built Documentation complete.",
        priorityNotes: "Troubleshooting Network related issues: CRC error on the network and lots of packet drops on the Cat6 cable connection.",
        risksNotes: "Network Related Issues — Suntrust Bank to procure fibre cable connections or bring in a Huawei S620 switch to test.",
        statusSnapshot: "AT_RISK",
        source: "MANUAL",
      },
      {
        projectId: suntrust.id,
        authorId: admin.id,
        updateDate: new Date("2026-01-16"),
        progressNotes: "Network issues resolved by replacing RJ45 cables with fiber cables.",
        priorityNotes: "Completing LCM Updates for Firmware",
        risksNotes: null,
        statusSnapshot: "ON_TRACK",
        source: "MANUAL",
      },
      {
        projectId: suntrust.id,
        authorId: admin.id,
        updateDate: new Date("2026-01-23"),
        progressNotes: "LCM Updates complete. Knowledge Transfer Complete. All Milestones Completed.",
        priorityNotes: null,
        risksNotes: null,
        statusSnapshot: "COMPLETED",
        source: "MANUAL",
      },
    ],
  })

  console.log("Suntrust Bank seeded.")

  // -------------------------------------------------------------------------
  // Project 2 — Meridian Port Services (COMPLETED)
  // -------------------------------------------------------------------------
  const mps = await prisma.project.upsert({
    where: { doNumber: "DO-0046324" },
    update: {},
    create: {
      doNumber: "DO-0046324",
      name: "Base Deploy + Nutanix Files",
      clientName: "Meridian Port Services",
      ownerId: eyram.id,
      createdById: admin.id,
      status: "COMPLETED",
      priority: "HIGH",
      progressPercent: 100,
      startDate: new Date("2026-01-07"),
      endDate: new Date("2026-03-12"),
      milestones: {
        create: [
          { title: "Nodes Racked", isCompleted: true, completedAt: new Date("2026-01-23"), orderIndex: 0 },
          { title: "Nodes Imaged", isCompleted: true, completedAt: new Date("2026-01-23"), orderIndex: 1 },
          { title: "Cluster Created", isCompleted: true, completedAt: new Date("2026-01-23"), orderIndex: 2 },
          { title: "Base Cluster Configuration", isCompleted: true, completedAt: new Date("2026-01-26"), orderIndex: 3 },
          { title: "Prism Central Installation", isCompleted: true, completedAt: new Date("2026-02-02"), orderIndex: 4 },
          { title: "Nutanix Files Installation", isCompleted: true, completedAt: new Date("2026-03-12"), orderIndex: 5 },
          { title: "As-Built Documentation Shared", isCompleted: true, completedAt: new Date("2026-03-12"), orderIndex: 6 },
        ],
      },
    },
  })

  await prisma.projectUpdate.createMany({
    skipDuplicates: true,
    data: [
      {
        projectId: mps.id,
        authorId: admin.id,
        updateDate: new Date("2026-01-07"),
        progressNotes: "Nodes are onsite. Racking to tentatively take place on 12th Jan, 2026.",
        priorityNotes: "Racking and base deployment",
        risksNotes: "Delayed due to dependencies on the customer's end: Ongoing Network Project",
        statusSnapshot: "AT_RISK",
        source: "MANUAL",
      },
      {
        projectId: mps.id,
        authorId: admin.id,
        updateDate: new Date("2026-01-23"),
        progressNotes: "Nodes have been racked in a temporary location. Nodes have been imaged. Clusters have been created.",
        priorityNotes: "Completing Base Cluster Configurations and installing Prism Central",
        risksNotes: null,
        statusSnapshot: "ON_TRACK",
        source: "MANUAL",
      },
      {
        projectId: mps.id,
        authorId: admin.id,
        updateDate: new Date("2026-02-05"),
        progressNotes: "Prism Central Installation Completed.",
        priorityNotes: "Troubleshooting unreachable node",
        risksNotes: "One node in the cluster is unreachable. A support case has been created to troubleshoot.",
        statusSnapshot: "AT_RISK",
        source: "MANUAL",
      },
      {
        projectId: mps.id,
        authorId: admin.id,
        updateDate: new Date("2026-02-18"),
        progressNotes: "Unreachable node troubleshot and fully up. Files Questionnaire received. Both Clusters registered with one Prism Central Instance.",
        priorityNotes: "Completing Nutanix Files Installation",
        risksNotes: "Customer requested one Prism Central Instance instead of two.",
        statusSnapshot: "ON_TRACK",
        source: "MANUAL",
      },
      {
        projectId: mps.id,
        authorId: admin.id,
        updateDate: new Date("2026-03-12"),
        progressNotes: "Files Installation Completed. Cluster and Files As-built documents shared. All milestones completed.",
        priorityNotes: null,
        risksNotes: null,
        statusSnapshot: "COMPLETED",
        source: "MANUAL",
      },
    ],
  })

  console.log("Meridian Port Services seeded.")

  // -------------------------------------------------------------------------
  // Project 3 — Uganda National Oil Company (COMPLETED)
  // -------------------------------------------------------------------------
  const unoc = await prisma.project.upsert({
    where: { doNumber: "DO-0049042" },
    update: {},
    create: {
      doNumber: "DO-0049042",
      name: "Nutanix Deployment",
      clientName: "Uganda National Oil Company (UNOC)",
      ownerId: akwasi.id,
      createdById: admin.id,
      status: "COMPLETED",
      priority: "HIGH",
      progressPercent: 100,
      startDate: new Date("2026-02-28"),
      endDate: new Date("2026-03-06"),
      milestones: {
        create: [
          { title: "Kickoff Call", isCompleted: true, completedAt: new Date("2026-02-24"), orderIndex: 0 },
          { title: "Cluster Questionnaire Received", isCompleted: true, completedAt: new Date("2026-03-02"), orderIndex: 1 },
          { title: "All 3 Nodes Imaged", isCompleted: true, completedAt: new Date("2026-03-04"), orderIndex: 2 },
          { title: "Cluster Formed", isCompleted: true, completedAt: new Date("2026-03-04"), orderIndex: 3 },
          { title: "Basic Cluster Configuration", isCompleted: true, completedAt: new Date("2026-03-04"), orderIndex: 4 },
          { title: "Prism Central Deployed", isCompleted: true, completedAt: new Date("2026-03-04"), orderIndex: 5 },
          { title: "As-Built Document Generated", isCompleted: true, completedAt: new Date("2026-03-04"), orderIndex: 6 },
          { title: "Knowledge Transfer Done", isCompleted: true, completedAt: new Date("2026-03-06"), orderIndex: 7 },
        ],
      },
    },
  })

  await prisma.projectUpdate.createMany({
    skipDuplicates: true,
    data: [
      {
        projectId: unoc.id,
        authorId: admin.id,
        updateDate: new Date("2026-03-02"),
        progressNotes: "Kickoff call took place on 24th February. Filled Cluster Questionnaire received. Onsite deployment set to begin on 3-Mar-2026.",
        priorityNotes: "Completing Deployment",
        risksNotes: "Delayed due to challenges in securing a visa for the initially assigned consultant. Substituted with Akwasi at the last minute.",
        statusSnapshot: "AT_RISK",
        source: "MANUAL",
      },
      {
        projectId: unoc.id,
        authorId: admin.id,
        updateDate: new Date("2026-03-04"),
        progressNotes: "All 3 nodes imaged. Cluster formed. Basic Cluster configuration completed. Prism Central Deployed. As-built document generated.",
        priorityNotes: "Update firewall rules in order to run firmware updates",
        risksNotes: "Firmware updates are being blocked by firewall rules.",
        statusSnapshot: "AT_RISK",
        source: "MANUAL",
      },
      {
        projectId: unoc.id,
        authorId: admin.id,
        updateDate: new Date("2026-03-06"),
        progressNotes: "Knowledge Transfer done. All milestones completed.",
        priorityNotes: "Troubleshooting Support issues: LCM updates blocked due to NTP issues. Firewall is blocking emails sent via smtp.office365.com.",
        risksNotes: "All milestones completed from a Nutanix point of view. Troubleshooting support issues are dependent on Customer.",
        statusSnapshot: "COMPLETED",
        source: "MANUAL",
      },
    ],
  })

  await prisma.risk.createMany({
    skipDuplicates: true,
    data: [
      {
        projectId: unoc.id,
        title: "LCM updates blocked due to NTP issues",
        description: "LCM firmware updates cannot proceed due to NTP configuration issues on the customer network.",
        severity: "MEDIUM",
        status: "OPEN",
        aiDetected: false,
      },
      {
        projectId: unoc.id,
        title: "Firewall blocking SMTP emails",
        description: "Firewall is blocking emails sent via smtp.office365.com. Dependent on customer to resolve.",
        severity: "LOW",
        status: "OPEN",
        aiDetected: false,
      },
    ],
  })

  console.log("Uganda National Oil Company seeded.")

  // -------------------------------------------------------------------------
  // Project 4 — FSDH Merchant Bank (ON_TRACK / Ongoing)
  // -------------------------------------------------------------------------
  const fsdh = await prisma.project.upsert({
    where: { doNumber: "DO-0049291" },
    update: {},
    create: {
      doNumber: "DO-0049291",
      name: "Nutanix Deployment",
      clientName: "FSDH Merchant Bank Limited",
      ownerId: victor.id,
      createdById: admin.id,
      status: "ON_TRACK",
      priority: "HIGH",
      progressPercent: 20,
      startDate: new Date("2026-03-04"),
      endDate: null,
      milestones: {
        create: [
          { title: "Local Partner Kickoff Call", isCompleted: true, completedAt: new Date("2026-03-04"), orderIndex: 0 },
          { title: "Customer Kickoff Call", isCompleted: true, completedAt: new Date("2026-03-17"), orderIndex: 1 },
          { title: "Cluster Questionnaire Received", isCompleted: false, orderIndex: 2 },
          { title: "Node Arrival & Racking", isCompleted: false, orderIndex: 3 },
          { title: "Base Cluster Configuration", isCompleted: false, orderIndex: 4 },
          { title: "Prism Central Deployment", isCompleted: false, orderIndex: 5 },
          { title: "As-Built Documentation", isCompleted: false, orderIndex: 6 },
          { title: "Knowledge Transfer", isCompleted: false, orderIndex: 7 },
          { title: "LCM Updates", isCompleted: false, orderIndex: 8 },
        ],
      },
    },
  })

  await prisma.projectUpdate.createMany({
    skipDuplicates: true,
    data: [
      {
        projectId: fsdh.id,
        authorId: admin.id,
        updateDate: new Date("2026-03-02"),
        progressNotes: "Local partner kickoff call scheduled for 4th March, 2026.",
        priorityNotes: "Completing Local partner and Nutanix Kickoff Call",
        risksNotes: null,
        statusSnapshot: "ON_TRACK",
        source: "MANUAL",
      },
      {
        projectId: fsdh.id,
        authorId: admin.id,
        updateDate: new Date("2026-03-04"),
        progressNotes: "Local partner Kickoff call taken place. Customer Kickoff Call expected to take place soon. Cluster Questionnaire to be shared with customer.",
        priorityNotes: "Customer Kickoff Call",
        risksNotes: null,
        statusSnapshot: "ON_TRACK",
        source: "MANUAL",
      },
      {
        projectId: fsdh.id,
        authorId: admin.id,
        updateDate: new Date("2026-03-17"),
        progressNotes: "Local Partner Kickoff Call with Nutanix Completed. Customer Kickoff Call Complete.",
        priorityNotes: "Awaiting node arrival",
        risksNotes: null,
        statusSnapshot: "ON_TRACK",
        source: "MANUAL",
      },
    ],
  })

  console.log("FSDH Merchant Bank seeded.")

  // -------------------------------------------------------------------------
  // Project 5 — Abbey Mortgage Bank (AWAITING_HARDWARE)
  // -------------------------------------------------------------------------
  const abbey = await prisma.project.upsert({
    where: { doNumber: "DO-0050157" },
    update: {},
    create: {
      doNumber: "DO-0050157",
      name: "Nutanix Deployment",
      clientName: "Abbey Mortgage Bank",
      ownerId: victor.id,
      createdById: admin.id,
      status: "AWAITING_HARDWARE",
      priority: "MEDIUM",
      progressPercent: 0,
      startDate: new Date("2026-01-01"),
      endDate: null,
      milestones: {
        create: [
          { title: "Hardware Arrival & Racking", isCompleted: false, orderIndex: 0 },
          { title: "Node Imaging", isCompleted: false, orderIndex: 1 },
          { title: "Cluster Formation", isCompleted: false, orderIndex: 2 },
          { title: "Base Cluster Configuration", isCompleted: false, orderIndex: 3 },
          { title: "Prism Central Deployment", isCompleted: false, orderIndex: 4 },
          { title: "As-Built Documentation", isCompleted: false, orderIndex: 5 },
          { title: "Knowledge Transfer", isCompleted: false, orderIndex: 6 },
        ],
      },
    },
  })

  console.log("Abbey Mortgage Bank seeded.")

  console.log(`
Seed complete. Projects created:
- DO-0047796  Suntrust Bank Nigeria Ltd       COMPLETED
- DO-0046324  Meridian Port Services           COMPLETED
- DO-0049042  Uganda National Oil Company      COMPLETED
- DO-0049291  FSDH Merchant Bank Limited       ON_TRACK
- DO-0050157  Abbey Mortgage Bank              AWAITING_HARDWARE

Delivery owners created:
- Victor Omola   (victor.omola@nutanix.com)
- Eyram Tagbor   (eyram.tagbor@nutanix.com)
- Akwasi Adjei   (akwasi.adjei@nutanix.com)
  `)
}

main()
  .catch((e) => {
    console.error("Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })