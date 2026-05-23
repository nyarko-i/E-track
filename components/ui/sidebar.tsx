"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  RiDashboardLine,
  RiFolderLine,
  RiFileTextLine,
  RiUserLine,
  // RiSettings3Line,
} from "react-icons/ri"

const navigation = [
  {
    label: "Dashboard",
    href: "/",
    icon: RiDashboardLine,
  },
  {
    label: "Projects",
    href: "/projects",
    icon: RiFolderLine,
  },
  {
    label: "Reports",
    href: "/reports",
    icon: RiFileTextLine,
  },
]

const adminNavigation = [
  {
    label: "Users",
    href: "/admin/users",
    icon: RiUserLine,
  },
]

type SidebarProps = {
  role: string
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname()

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/"
    return pathname.startsWith(href)
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-56 bg-[#0a1628] flex flex-col z-40">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-white/10 flex items-center justify-center shrink-0">
            <span className="text-white text-xs font-bold">ET</span>
          </div>
          <div>
            <p className="text-white text-sm font-semibold leading-none">
              E-Track
            </p>
            <p className="text-white/40 text-[10px] mt-0.5">Enable IT Ghana</p>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors duration-150",
              isActive(item.href)
                ? "bg-white/10 text-white font-medium"
                : "text-white/60 hover:text-white hover:bg-white/5"
            )}
          >
            <item.icon size={17} />
            {item.label}
          </Link>
        ))}

        {/* Admin-only section */}
        {role === "ADMIN" && (
          <div className="mt-4 pt-4 border-t border-white/10 flex flex-col gap-0.5">
            <p className="px-3 mb-1 text-[10px] font-medium text-white/30 uppercase tracking-wider">
              Admin
            </p>
            {adminNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors duration-150",
                  isActive(item.href)
                    ? "bg-white/10 text-white font-medium"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                )}
              >
                <item.icon size={17} />
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </nav>

      {/* Bottom settings link
      <div className="px-3 py-3 border-t border-white/10">
        <Link
          href="/settings"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/5 transition-colors duration-150"
        >
          <RiSettings3Line size={17} />
          Settings
        </Link>
      </div> */}
    </aside>
  )
}