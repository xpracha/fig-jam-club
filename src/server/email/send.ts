// Email delivery (Resend's HTTP API). Without RESEND_API_KEY, e.g. locally and
// in tests, emails are only written to the server log.

export interface Email {
  to: string;
  subject: string;
  text: string;
}

const RESEND_URL = "https://api.resend.com/emails";

const deliver = async (email: Email, apiKey: string) => {
  const response = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "FI-g Jam Club <onboarding@resend.dev>",
      to: email.to,
      subject: email.subject,
      text: email.text,
    }),
  });
  if (!response.ok) {
    throw new Error(`Email to ${email.to} failed: ${response.status}`);
  }
};

/**
 * Sends the emails, one per recipient. Called after the change they report is
 * saved, so a failed email is logged and never undoes the change.
 */
export const sendEmails = async (emails: Email[]): Promise<void> => {
  const apiKey = process.env.RESEND_API_KEY;
  const results = await Promise.allSettled(
    emails.map(async (email) => {
      if (!apiKey) {
        console.info(`[email] to ${email.to}: ${email.subject}`);
        return;
      }
      await deliver(email, apiKey);
    })
  );
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("[email]", result.reason);
    }
  }
};
