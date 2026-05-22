import { PrismaClient } from "@prisma/client"

// PrismaClient is attached to the global object in development to prevent
// exhausting the database connection limit due to hot module reloading.
// In production a single instance is created and reused for the process lifetime.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma