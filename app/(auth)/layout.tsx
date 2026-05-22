// Minimal layout for authentication pages — no sidebar or navbar.
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}