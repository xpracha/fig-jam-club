import { describe, expect, it } from "vitest";

import { forgotPasswordSchema, resetPasswordSchema } from "./schemas";

describe("forgotPasswordSchema (AUTH-2)", () => {
  it("needs a valid email", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "petra@example.com" }).success
    ).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "petra" }).success).toBe(
      false
    );
  });
});

describe("resetPasswordSchema (AUTH-2)", () => {
  it("accepts a long enough password typed twice", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "new-secret-123",
        confirmPassword: "new-secret-123",
      }).success
    ).toBe(true);
  });

  it("flags the confirmation when the passwords differ", () => {
    const result = resetPasswordSchema.safeParse({
      password: "new-secret-123",
      confirmPassword: "new-secret-124",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["confirmPassword"],
        message: "The passwords do not match",
      }),
    ]);
  });

  it("rejects a password that is too short", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "short",
        confirmPassword: "short",
      }).success
    ).toBe(false);
  });
});
