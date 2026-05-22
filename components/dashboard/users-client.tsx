/* eslint-disable @typescript-eslint/no-unused-vars */
"use client"

import { useState } from "react"
import Image from "next/image"
import { RiUserLine, RiShieldLine } from "react-icons/ri"
import { Button } from "@/components/ui/button"
import { formatDate, cn } from "@/lib/utils"
import type { Role } from "@prisma/client"

type User = {
  id: string
  name: string | null
  email: string | null
  image: string | null
  role: Role
  createdAt: Date
  lastLogin: Date | null
}

type Props = {
  users: User[]
  currentUserId: string
}

const roleOptions: { value: Role; label: string }[] = [
  { value: "VIEWER", label: "Viewer" },
  { value: "DELIVERY_OWNER", label: "Delivery Owner" },
  { value: "ADMIN", label: "Admin" },
]

const roleBadgeClasses: Record<Role, string> = {
  ADMIN: "bg-[#e8edf5] text-[#0a1628] border-[#c5d0e0]",
  DELIVERY_OWNER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  VIEWER: "bg-[#f1f5f9] text-[#64748b] border-[#e2e8f0]",
}

export function UsersClient({ users, currentUserId }: Props) {
  const [localUsers, setLocalUsers] = useState(users)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleRoleChange = async (userId: string, newRole: Role) => {
    // Prevent an admin from demoting themselves.
    if (userId === currentUserId) {
      setError("You cannot change your own role.")
      return
    }

    setUpdating(userId)
    setError(null)

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? "Failed to update role.")
        return
      }

      setLocalUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      )
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      <div className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#e2e8f0] bg-[#f8fafc]">
              <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                User
              </th>
              <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                Current Role
              </th>
              <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                Last Login
              </th>
              <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                Joined
              </th>
              <th className="text-left px-5 py-3 text-xs font-medium text-[#64748b] uppercase tracking-wide">
                Change Role
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f1f5f9]">
            {localUsers.map((user) => (
              <tr
                key={user.id}
                className={cn(
                  "transition-colors",
                  user.id === currentUserId && "bg-[#f8fafc]"
                )}
              >
                {/* User */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    {user.image ? (
                      <Image
                        src={user.image}
                        alt={user.name ?? "User"}
                        width={32}
                        height={32}
                        className="rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#e8edf5] flex items-center justify-center shrink-0">
                        <RiUserLine size={15} className="text-[#0a1628]" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-[#0f172a]">
                        {user.name ?? "—"}
                        {user.id === currentUserId && (
                          <span className="ml-1.5 text-xs text-[#94a3b8]">
                            (you)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#94a3b8]">{user.email}</p>
                    </div>
                  </div>
                </td>

                {/* Role badge */}
                <td className="px-5 py-3.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border",
                      roleBadgeClasses[user.role]
                    )}
                  >
                    <RiShieldLine size={11} />
                    {roleOptions.find((r) => r.value === user.role)?.label}
                  </span>
                </td>

                {/* Last login */}
                <td className="px-5 py-3.5">
                  <span className="text-sm text-[#64748b]">
                    {user.lastLogin ? formatDate(user.lastLogin) : "Never"}
                  </span>
                </td>

                {/* Joined */}
                <td className="px-5 py-3.5">
                  <span className="text-sm text-[#64748b]">
                    {formatDate(user.createdAt)}
                  </span>
                </td>

                {/* Role change */}
                <td className="px-5 py-3.5">
                  {user.id === currentUserId ? (
                    <span className="text-xs text-[#94a3b8]">—</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <select
                        value={user.role}
                        disabled={updating === user.id}
                        onChange={(e) =>
                          handleRoleChange(user.id, e.target.value as Role)
                        }
                        className="text-sm border border-[#e2e8f0] rounded-lg px-3 py-1.5 bg-white text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#1a3560] cursor-pointer disabled:opacity-50"
                      >
                        {roleOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      {updating === user.id && (
                        <span className="inline-block w-3.5 h-3.5 border-2 border-[#0a1628] border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[#94a3b8]">
        {localUsers.length} user{localUsers.length !== 1 ? "s" : ""} with
        access to E-Track.
      </p>
    </div>
  )
}