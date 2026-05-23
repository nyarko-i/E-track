"use client"

import { useState } from "react"
import { Sidebar } from "@/components/ui/sidebar"
import { Navbar } from "@/components/ui/navbar"
import type { SafeUser } from "@/types"

type ShellProps = {
  user: SafeUser
  children: React.ReactNode
}

// Client shell that owns sidebar collapsed/mobile state.
// All authenticated layouts render through this component.
export function Shell({ user, children }: ShellProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Sidebar
        role={user.role}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapse={setCollapsed}
        onMobileClose={() => setMobileOpen(false)}
      />

      <Navbar
        user={user}
        collapsed={collapsed}
        onMobileOpen={() => setMobileOpen(true)}
      />

      <main
        className={[
          "pt-14 min-h-screen transition-all duration-300 ease-in-out",
          // On desktop, shift content based on sidebar width.
          collapsed ? "lg:ml-16" : "lg:ml-56",
          // On mobile, no left margin — full width.
          "ml-0",
        ].join(" ")}
      >
        <div className="p-4 sm:p-6">{children}</div>
      </main>
    </div>
  )
}