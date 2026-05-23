/* eslint-disable react-hooks/static-components */
"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import {
  RiDashboardLine,
  RiFolderLine,
  RiFileTextLine,
  RiUserLine,
  RiMenuLine,
  RiCloseLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
} from "react-icons/ri"

const navigation = [
  { label: "Dashboard", href: "/", icon: RiDashboardLine },
  { label: "Projects", href: "/projects", icon: RiFolderLine },
  { label: "Reports", href: "/reports", icon: RiFileTextLine },
]

const adminNavigation = [
  { label: "Users", href: "/admin/users", icon: RiUserLine },
]

type SidebarProps = {
  role: string
  collapsed: boolean
  mobileOpen: boolean
  onCollapse: (val: boolean) => void
  onMobileClose: () => void
}

export function Sidebar({
  role,
  collapsed,
  mobileOpen,
  onCollapse,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname()
  const overlayRef = useRef<HTMLDivElement>(null)

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/"
    return pathname.startsWith(href)
  }

  useEffect(() => {
    onMobileClose()
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <>
      {navigation.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onClick}
          title={collapsed ? item.label : undefined}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors duration-150",
            collapsed ? "justify-center px-2" : "",
            isActive(item.href)
              ? "bg-white/10 text-white font-medium"
              : "text-white/60 hover:text-white hover:bg-white/5"
          )}
        >
          <item.icon size={18} className="shrink-0" />
          {!collapsed && <span>{item.label}</span>}
        </Link>
      ))}

      {role === "ADMIN" && (
        <div className={cn("mt-4 pt-4 border-t border-white/10 flex flex-col gap-0.5")}>
          {!collapsed && (
            <p className="px-3 mb-1 text-[10px] font-medium text-white/30 uppercase tracking-wider">
              Admin
            </p>
          )}
          {adminNavigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClick}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors duration-150",
                collapsed ? "justify-center px-2" : "",
                isActive(item.href)
                  ? "bg-white/10 text-white font-medium"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              )}
            >
              <item.icon size={18} className="shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          ))}
        </div>
      )}
    </>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden lg:flex fixed left-0 top-0 h-screen bg-[#0a1628] flex-col z-40",
          "transition-all duration-300 ease-in-out",
          collapsed ? "w-16" : "w-56"
        )}
      >
        {/* Logo */}
        <div
          className={cn(
            "flex flex-col items-center justify-center border-b border-white/10 shrink-0 py-6",
            collapsed ? "px-2" : "px-5"
          )}
        >
          {!collapsed ? (
            <>
              <Image
                src="/logo.png"
                alt="E-Track Logo"
                width={56}
                height={56}
                unoptimized
                priority
                className="rounded-xl object-contain mb-3"
              />
              <p className="text-white text-base font-bold leading-none tracking-wide">
                E-Track
              </p>
              <p className="text-white/40 text-[11px] mt-1.5 tracking-wider uppercase">
                Enable IT Ghana
              </p>
            </>
          ) : (
            <Image
              src="/logo.png"
              alt="E-Track"
              width={32}
              height={32}
              unoptimized
              priority
              className="rounded-lg object-contain"
            />
          )}
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-2 py-4 flex flex-col gap-0.5 overflow-y-auto">
          <NavLinks />
        </nav>

        {/* Collapse toggle */}
        <div className="px-2 py-3 border-t border-white/10">
          <button
            onClick={() => onCollapse(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={[
              "absolute -right-3 top-6 z-50",
              "w-6 h-6 rounded-full",
              "bg-white border border-[#e2e8f0] shadow-sm",
              "flex items-center justify-center",
              "text-[#64748b] hover:text-[#0a1628] hover:border-[#0a1628]",
              "transition-colors duration-150",
            ].join(" ")}
          >
            {collapsed ? <RiArrowRightSLine size={14} /> : <RiArrowLeftSLine size={14} />}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          ref={overlayRef}
          className="lg:hidden fixed inset-0 z-50 flex"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          onClick={(e) => {
            if (e.target === overlayRef.current) onMobileClose()
          }}
        >
          <div className="w-64 h-full bg-[#0a1628] flex flex-col shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
              <div className="flex flex-col items-start gap-2">
                <Image
                  src="/logo.png"
                  alt="E-Track Logo"
                  width={44}
                  height={44}
                  unoptimized
                  priority
                  className="rounded-xl object-contain"
                />
                <div>
                  <p className="text-white text-sm font-semibold leading-none">E-Track</p>
                  <p className="text-white/40 text-[10px] mt-0.5">Enable IT Ghana</p>
                </div>
              </div>
              <button
                onClick={onMobileClose}
                className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
              >
                <RiCloseLine size={18} />
              </button>
            </div>

            {/* Nav links */}
            <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
              <NavLinks onClick={onMobileClose} />
            </nav>
          </div>
        </div>
      )}
    </>
  )
}

export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="lg:hidden p-2 rounded-lg text-[#64748b] hover:text-[#0f172a] hover:bg-[#f1f5f9] transition-colors"
    >
      <RiMenuLine size={20} />
    </button>
  )
}