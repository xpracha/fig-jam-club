import "dotenv/config";
import { defineConfig } from "drizzle-kit";

import { databaseCredentials } from "./src/server/db/credentials";

export default defineConfig({
  dialect: "turso",
  // One file per table; index.ts only re-exports them.
  schema: "./src/server/db/schema/*",
  out: "./drizzle",
  dbCredentials: databaseCredentials,
});
