import { EMAIL_SIGN_OFF } from "@/lib/constants";
// Account emails (AUTH-2): verify the email address, reset the password.
// Plain builders; Better Auth makes the links and src/server/auth/config.ts
// sends them. No "server-only" imports: the Better Auth CLI loads the config.
import type { Email } from "@/server/email/send";

/** The account an email goes to, as Better Auth passes it. */
interface Account {
  email: string;
  name: string;
}

/** Sent after sign-up and after the email on the profile changes. */
export const verificationEmail = (account: Account, url: string): Email => ({
  to: account.email,
  subject: "Verify your email for FI-g Jam Club",
  text:
    `Hi ${account.name},\n\n` +
    "please confirm this is your email address by opening this link:\n\n" +
    `${url}\n\n` +
    "The link works for one hour. If you did not create an account, you " +
    `can ignore this email.${EMAIL_SIGN_OFF}`,
});

/** Sent from the forgot-password page. */
export const passwordResetEmail = (account: Account, url: string): Email => ({
  to: account.email,
  subject: "Reset your FI-g Jam Club password",
  text:
    `Hi ${account.name},\n\n` +
    "someone asked to reset the password of your account. To choose a new " +
    "one, open this link:\n\n" +
    `${url}\n\n` +
    "The link works for one hour. If it was not you, ignore this email: " +
    `your password stays the same.${EMAIL_SIGN_OFF}`,
});
