// No "server-only" here: loaded by the Better Auth CLI via ../auth/config.ts.
// App code should import from "@/server/db", which has the guard.
import { drizzle } from "drizzle-orm/libsql";

import { databaseCredentials } from "./credentials";
// "/index" spelled out: the Better Auth CLI loads this file and does not resolve folders.
import * as schema from "./schema/index";

export const db = drizzle({ connection: databaseCredentials, schema });
