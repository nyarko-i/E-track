import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Sidebar } from "@/components/ui/sidebar"
import { Navbar } from "@/components/ui/navbar"

// All routes inside (dashboard) are protected.
// Unauthenticated users are redirected to the login page.
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
    },
  })

  if (!user) {
    redirect("/login")
  }

  // FIX:
  // Prisma write operations during Server Component render can trigger
  // Next.js 16 + Turbopack + Prisma engine auto-switch bug.
  //
  // If you still want "lastLogin update", we can move it safely to:
  // - server action OR
  // - API route (/api/user/heartbeat)

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Sidebar role={user.role} />
      <Navbar user={user} />
      <main className="ml-56 pt-14 min-h-screen">
        <div className="p-6">{children}</div>
      </main>
    </div>
  )
}