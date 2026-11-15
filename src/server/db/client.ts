// No "server-only" here: loaded by the Better Auth CLI via ../auth/config.ts.
// App code should import from "@/server/db", which has the guard.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

// postgres-js connects lazily, so importing this without DATABASE_URL (e.g. at build time) is safe.
const client = postgres(process.env.DATABASE_URL ?? "");

export const db = drizzle(client, { schema });
