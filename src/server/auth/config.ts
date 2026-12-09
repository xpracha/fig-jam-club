// No "server-only" here: the Better Auth CLI (`npm run auth:generate`) cannot load files that import it.
// App code should import from "@/server/auth", which has the guard.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/constants";
import {
  passwordResetEmail,
  verificationEmail,
} from "@/modules/users/lib/auth-emails";
import { consentFromSignUp } from "@/modules/users/lib/consent";
import { db } from "@/server/db/client";
// "/index" spelled out: the Better Auth CLI does not resolve a folder to its index file.
import * as schema from "@/server/db/schema/index";
// Not "@/server/email": its "server-only" guard would break the CLI too.
import { sendEmails } from "@/server/email/send";

// Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    // AUTH-2: the link goes through /api/auth/reset-password/:token, which
    // redirects to the /reset-password page with the token (or an error).
    sendResetPassword: async ({ user, url }) => {
      await sendEmails([passwordResetEmail(user, url)]);
    },
    // A reset password logs out every device, e.g. one a thief still has.
    revokeSessionsOnPasswordReset: true,
  },
  // AUTH-2: verification does not gate logging in. An admin approves every
  // account by hand anyway (AUTH-3), so a verified email adds no access; the
  // link only confirms the address the club emails (AUTH-4, JAM-8, JAM-9).
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmails([verificationEmail(user, url)]);
    },
  },
  // Better Auth sends its emails in the background, so the reply does not
  // wait for Resend and its timing does not tell whether an email exists.
  advanced: { backgroundTasks: { handler: after } },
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
      // GDPR consent (NFR-5), set from the sign-up form by the
      // databaseHooks below, never straight from the request.
      termsAcceptedAt: { type: "date", required: false, input: false },
      photoConsent: {
        type: "boolean",
        required: true,
        defaultValue: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // NFR-5: a sign-up must accept the terms and the privacy notice; the
        // photo consent is optional. The server checks it (NFR-4), as the
        // request need not come from our form.
        before: (user, context) => {
          if (context?.path !== "/sign-up/email") {
            return Promise.resolve();
          }
          const consent = consentFromSignUp(context.body, new Date());
          if (!consent) {
            throw new APIError("BAD_REQUEST", {
              message: "Accept the terms and the privacy notice to sign up",
            });
          }
          return Promise.resolve({ data: { ...user, ...consent } });
        },
      },
    },
  },
  // Must stay last: lets server actions set auth cookies.
  plugins: [nextCookies()],
});
