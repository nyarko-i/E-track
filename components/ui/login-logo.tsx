"use client"

import Image from "next/image"

export function LoginLogo() {
  return (
    <Image
      src="/logo.png"
      alt="E-Track Logo"
      width={64}
      height={64}
      style={{ width: "64px", height: "64px" }}
      className="rounded-xl object-contain"
      priority
    />
  )
}