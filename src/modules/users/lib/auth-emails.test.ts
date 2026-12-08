import { describe, expect, it } from "vitest";

import { passwordResetEmail, verificationEmail } from "./auth-emails";

const PETRA = { email: "petra@example.com", name: "Petra" };
const LINK = "http://localhost:3000/api/auth/verify-email?token=abc";

describe("account emails (AUTH-2)", () => {
  it("sends the verification link to the account's address", () => {
    const email = verificationEmail(PETRA, LINK);

    expect(email.to).toBe("petra@example.com");
    expect(email.subject).toBe("Verify your email for FI-g Jam Club");
    expect(email.text).toContain("Hi Petra,");
    expect(email.text).toContain(LINK);
  });

  it("sends the password reset link to the account's address", () => {
    const email = passwordResetEmail(PETRA, LINK);

    expect(email.to).toBe("petra@example.com");
    expect(email.subject).toBe("Reset your FI-g Jam Club password");
    expect(email.text).toContain(LINK);
    expect(email.text).toContain("your password stays the same");
  });
});
