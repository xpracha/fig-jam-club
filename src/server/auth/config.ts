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
  // run `npm run auth:generate`, then `npm run db:generate`. The generator drops
  // the type annotation on approvedBy's self-reference: add it back by hand
  // (`(): AnySQLiteColumn => user.id`, see schema/auth.ts).
  // `input: false`: set by the app (admins), never by the sign-up request.
  user: {
    additionalFields: {
      // The default only lets the migration add the column; the forms require a surname.
      surname: { type: "string", required: true, defaultValue: "" },
      // Literal arrays become enum columns (checked by TypeScript, not by SQLite).
      role: {
        type: ["member", "manager", "admin"],
        required: true,
        defaultValue: "member",
        input: false,
      },
      // A PENDING account has no role yet and sees only the waiting page and
      // its profile (AUTH-3, src/proxy.ts).
      // There is no rejected status: rejecting deletes the account (AUTH-4).
      accountStatus: {
        type: ["PENDING", "APPROVED"],
        required: true,
        defaultValue: "PENDING",
        input: false,
      },
      approvedAt: { type: "date", required: false, input: false },
      // The approving admin's id; cleared when that admin's account is deleted.
      approvedBy: {
        type: "string",
        required: false,
        input: false,
        references: { model: "user", field: "id", onDelete: "set null" },
      },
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
