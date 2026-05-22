import "dotenv/config"
import { defineConfig } from "prisma/config"

// DATABASE_URL uses the connection pooler (port 6543) for all runtime queries.
// To run future migrations, temporarily swap this to process.env.DIRECT_URL,
// run the migration, then swap back.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL!,
  },
})