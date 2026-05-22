import { handlers } from "@/lib/auth"

// NextAuth route handler — processes all authentication requests.
// Covers: /api/auth/signin, /api/auth/signout, /api/auth/callback/google, etc.
export const { GET, POST } = handlers