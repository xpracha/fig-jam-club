// No "server-only" here: the Better Auth CLI (`npm run auth:generate`) cannot load files that import it.
// App code should import from "@/server/auth", which has the guard.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/server/db/client";
import * as schema from "@/server/db/schema";

// Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
  },
  // Must stay last: lets server actions set auth cookies.
  plugins: [nextCookies()],
});
