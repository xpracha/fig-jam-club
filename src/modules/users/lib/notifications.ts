import { EMAIL_SIGN_OFF } from "@/lib/constants";
// Emails about an account's registration: approved or rejected (AUTH-4).
// Plain builders; the server action decides when to send them.
import type { Email } from "@/server/email";

import type { ReviewUserInput } from "../schemas";

/** The email telling a pending account what an admin decided. */
export const reviewedAccountEmail = (
  person: { email: string; name: string },
  decision: ReviewUserInput["decision"]
): Email =>
  decision === "approve"
    ? {
        to: person.email,
        subject: "Your FI-g Jam Club account is approved",
        text:
          `Hi ${person.name},\n\n` +
          "an admin approved your account. Sign in to sign up for jam " +
          `sessions, vote for songs and suggest new ones.${EMAIL_SIGN_OFF}`,
      }
    : {
        to: person.email,
        subject: "Your FI-g Jam Club registration was not approved",
        text:
          `Hi ${person.name},\n\n` +
          "an admin did not approve your registration, so the account was " +
          "deleted together with its data. If you think this is a mistake, " +
          `ask a club admin and register again.${EMAIL_SIGN_OFF}`,
      };
