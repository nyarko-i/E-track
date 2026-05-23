"use client"

import { signOut } from "next-auth/react"
import { RiLogoutBoxLine, RiUserLine } from "react-icons/ri"
import { Button } from "@/components/ui/button"
import { MobileMenuButton } from "@/components/ui/sidebar"
import type { SafeUser } from "@/types"
import Image from "next/image"

type NavbarProps = {
  user: SafeUser
  collapsed: boolean
  onMobileOpen: () => void
}

const roleLabels: Record<string, string> = {
  ADMIN: "Admin",
  DELIVERY_OWNER: "Delivery Owner",
  VIEWER: "Viewer",
}

export function Navbar({ user, collapsed, onMobileOpen }: NavbarProps) {
  return (
    <header
      className={[
        "fixed top-0 right-0 h-14 bg-white border-b border-[#e2e8f0]",
        "flex items-center justify-between px-4 sm:px-6 z-30",
        "transition-all duration-300 ease-in-out",
        // On desktop shift left edge based on sidebar state.
        collapsed ? "lg:left-16" : "lg:left-56",
        // On mobile always full width.
        "left-0",
      ].join(" ")}
    >
      {/* Left — hamburger on mobile, empty on desktop */}
      <MobileMenuButton onClick={onMobileOpen} />
      <div className="hidden lg:block" />

      {/* Right — user info and sign out */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name ?? "User"}
              width={28}
              height={28}
              className="rounded-full object-cover"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-[#e8edf5] flex items-center justify-center">
              <RiUserLine size={15} className="text-[#0a1628]" />
            </div>
          )}
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-[#0f172a] leading-none">
              {user.name ?? user.email}
            </p>
            <p className="text-[11px] text-[#94a3b8] mt-0.5">
              {roleLabels[user.role] ?? user.role}
            </p>
          </div>
        </div>

        <div className="w-px h-5 bg-[#e2e8f0]" />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="text-[#64748b]"
        >
          <RiLogoutBoxLine size={15} />
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      </div>
    </header>
  )
}