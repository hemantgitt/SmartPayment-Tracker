import "dotenv/config"
import { defineConfig } from "prisma/config"

// Migrations use the direct Supabase connection (port 5432). The app itself uses
// DATABASE_URL (the pooler, port 6543) through the pg adapter in lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"] },
})
