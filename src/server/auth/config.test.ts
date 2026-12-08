// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
// Runs Better Auth's real sign-up against the in-memory database.
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/server/db/client";
import { user } from "@/server/db/schema";
import { sendEmails } from "@/server/email/send";

import { auth } from "./config";

vi.mock("@/server/db/client", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});
// No real emails; the verification email is checked by its call.
vi.mock("@/server/email/send", () => ({ sendEmails: vi.fn() }));
// Outside a request: send the background emails at once.
vi.mock("next/server", () => ({
  after: (task: Promise<unknown>) => task,
}));

const signUp = (body: Record<string, unknown>) =>
  auth.api.signUpEmail({
    body: {
      name: "Petra",
      surname: "Nová",
      email: "petra.nova@example.com",
      password: "secret-123",
      ...body,
    },
  });

const stored = () =>
  db.query.user.findFirst({ where: eq(user.email, "petra.nova@example.com") });

beforeEach(async () => {
  await db.delete(user);
  vi.mocked(sendEmails).mockClear();
});

describe("sign-up consent (NFR-5)", () => {
  it("refuses a sign-up without the accepted terms", async () => {
    await expect(signUp({})).rejects.toThrow(
      "Accept the terms and the privacy notice to sign up"
    );
    expect(await stored()).toBeUndefined();
  });

  it("stores when the terms were accepted, with the server's time", async () => {
    const before = Date.now();

    await signUp({ termsAccepted: true });

    const row = await stored();
    expect(row?.termsAcceptedAt?.getTime()).toBeGreaterThanOrEqual(
      before - 1000
    );
    expect(row?.photoConsent).toBe(false);
    expect(row?.accountStatus).toBe("PENDING");
  });

  it("refuses a consent time sent by the browser", async () => {
    await expect(
      signUp({ termsAccepted: true, termsAcceptedAt: "2001-01-01" })
    ).rejects.toThrow("termsAcceptedAt is not allowed to be set");
  });

  it("stores the optional photo consent", async () => {
    await signUp({ termsAccepted: true, photoConsent: true });

    const row = await stored();
    expect(row?.photoConsent).toBe(true);
  });
});

describe("email verification (AUTH-2)", () => {
  it("emails a verification link after sign-up", async () => {
    await signUp({ termsAccepted: true });

    expect(sendEmails).toHaveBeenCalledWith([
      expect.objectContaining({
        to: "petra.nova@example.com",
        subject: "Verify your email for FI-g Jam Club",
        text: expect.stringContaining("/verify-email?token="),
      }),
    ]);
  });
});
