// No "server-only" here: the Better Auth CLI (`npm run auth:generate`) cannot load files that import it.
// App code should import from "@/server/auth", which has the guard.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password";
import { db } from "@/server/db/client";
// "/index" spelled out: the Better Auth CLI does not resolve a folder to its index file.
import * as schema from "@/server/db/schema/index";

// Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },
  // USER columns from docs/erd beyond Better Auth's own. After changing these,
  // run `npm run auth:generate`, then `npm run db:generate`.
  // `input: false`: set by the app (admins), never by the sign-up request.
  user: {
    additionalFields: {
      // The default only lets the migration add the column; the forms require a surname.
      surname: { type: "string", required: true, defaultValue: "" },
      role: {
        type: "string",
        required: true,
        defaultValue: "member",
        input: false,
      },
      // Anyone not APPROVED is treated as a guest (see effectiveRole).
      accountStatus: {
        type: "string",
        required: true,
        defaultValue: "PENDING",
        input: false,
      },
      approvedAt: { type: "date", required: false, input: false },
      // The approving admin's id. No foreign key: a self-reference on Better Auth's
      // generated table doesn't type-check, and SQLite can't add one to an existing table.
      approvedBy: { type: "string", required: false, input: false },
      // GDPR consent (NFR-5); filled in once the sign-up form asks for it.
      termsAcceptedAt: { type: "date", required: false, input: false },
      photoConsent: {
        type: "boolean",
        required: true,
        defaultValue: false,
        input: false,
      },
    },
  },
  // Must stay last: lets server actions set auth cookies.
  plugins: [nextCookies()],
});
