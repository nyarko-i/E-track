import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
// import AzureAD from "next-auth/providers/microsoft-entra-id"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import type { Role } from "@prisma/client"

// Extends the default NextAuth session type to include the user's role and id.
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
      role: Role
    }
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    // Google OAuth — active provider.
    // Users sign in with their personal Gmail accounts.
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),

    // Microsoft Entra ID (Azure AD) — reserved for future use.
    // When the company is ready to switch to work accounts:
    // 1. Fill in AZURE_AD_CLIENT_ID, AZURE_AD_CLIENT_SECRET, AZURE_AD_TENANT_ID in .env
    // 2. Comment out the Google provider above
    // 3. Uncomment the AzureAD provider below
    // AzureAD({
    //   clientId: process.env.AZURE_AD_CLIENT_ID!,
    //   clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
    //   tenantId: process.env.AZURE_AD_TENANT_ID!,
    // }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id

        // Fetch the user's role from the database on every session call.
        // This ensures role changes made by an admin take effect immediately.
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { role: true },
        })

        session.user.role = dbUser?.role ?? "VIEWER"
      }
      return session
    },
    async signIn({ user }) {
      // Blocks sign-in for any account not on the approved domain.
      // Change this to your company domain when switching to work accounts.
      // For now all Gmail accounts are permitted — access is controlled via roles.
      if (!user.email) return false
      return true
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
})