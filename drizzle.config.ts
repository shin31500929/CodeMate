import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Next.jsと同じ規則で.env.localを読み込む
loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
