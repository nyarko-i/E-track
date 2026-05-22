import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NewProjectForm } from "@/components/projects/new-project-form"

export const metadata = {
  title: "New Project",
}

// Only ADMIN and DELIVERY_OWNER can access this page.
export default async function NewProjectPage() {
  const session = await auth()

  if (!session?.user) redirect("/login")

  if (
    session.user.role !== "ADMIN" &&
    session.user.role !== "DELIVERY_OWNER"
  ) {
    redirect("/")
  }

  // Fetch all users to populate the owner dropdown.
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  })

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[#0f172a]">New Project</h1>
        <p className="text-sm text-[#64748b] mt-0.5">
          Create a new IT deployment project.
        </p>
      </div>

      <NewProjectForm
        users={users}
        currentUserId={session.user.id}
      />
    </div>
  )
}