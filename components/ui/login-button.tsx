"use client"

import { signIn } from "next-auth/react"
import { useState } from "react"
import { RiGoogleLine } from "react-icons/ri"
import { Button } from "@/components/ui/button"

// Handles the Google OAuth sign-in flow.
// When switching to Microsoft, replace signIn("google") with signIn("azure-ad")
// and update the button label and icon accordingly.
export function LoginButton() {
  const [loading, setLoading] = useState(false)

  const handleSignIn = async () => {
    setLoading(true)
    await signIn("google", { callbackUrl: "/" })
  }

  return (
    <Button
      variant="secondary"
      size="lg"
      loading={loading}
      onClick={handleSignIn}
      className="w-full justify-center border-[#e2e8f0]"
    >
      {!loading && <RiGoogleLine size={16} />}
      {loading ? "Signing in..." : "Continue with Google"}
    </Button>
  )
}