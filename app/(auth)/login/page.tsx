import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { LoginButton } from "@/components/ui/login-button"

export const metadata = {
  title: "Sign In",
}

export default async function LoginPage() {
  const session = await auth()

  // Already authenticated — send to dashboard.
  if (session?.user) {
    redirect("/")
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Card */}
        <div className="bg-white border border-[#e2e8f0] rounded-xl shadow-sm overflow-hidden">
          {/* Brand header */}
          <div className="bg-[#0a1628] px-8 py-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-lg font-bold">ET</span>
            </div>
            <h1 className="text-white text-xl font-semibold">E-Track</h1>
            <p className="text-white/50 text-sm mt-1">Enable IT Ghana</p>
          </div>

          {/* Login form */}
          <div className="px-8 py-8">
            <p className="text-[#0f172a] text-sm font-medium mb-1">
              Welcome back
            </p>
            <p className="text-[#64748b] text-sm mb-6">
              Sign in to access the project management platform.
            </p>

            <LoginButton />

            <p className="text-center text-xs text-[#94a3b8] mt-6">
              Access is restricted to Enable IT Ghana team members only.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-[#94a3b8] mt-4">
          E-Track v1.0 &mdash; Internal use only
        </p>
      </div>
    </div>
  )
}