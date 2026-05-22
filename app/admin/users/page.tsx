import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UsersClient } from "@/components/dashboard/users-client"

export const metadata = {
  title: "User Management",
}

// Restricted to ADMIN only.
export default async function UsersPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  if (session.user.role !== "ADMIN") redirect("/")

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      createdAt: true,
      lastLogin: true,
    },
  })

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[#0f172a]">
          User Management
        </h1>
        <p className="text-sm text-[#64748b] mt-0.5">
          Manage team access and roles. New users default to Viewer until
          promoted.
        </p>
      </div>

      <UsersClient users={users} currentUserId={session.user.id} />
    </div>
  )
}