import { describe, expect, it } from "vitest";

import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signUpSchema,
} from "./schemas";

const SIGN_UP = {
  name: "Petra",
  surname: "Nová",
  email: "petra@example.com",
  password: "secret-123",
  termsAccepted: true,
  photoConsent: false,
};

describe("signUpSchema (NFR-5)", () => {
  it("accepts a sign-up with the terms accepted, photo consent optional", () => {
    expect(signUpSchema.safeParse(SIGN_UP).success).toBe(true);
    expect(
      signUpSchema.safeParse({ ...SIGN_UP, photoConsent: true }).success
    ).toBe(true);
  });

  it("requires the terms and the privacy notice to be accepted", () => {
    const result = signUpSchema.safeParse({ ...SIGN_UP, termsAccepted: false });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["termsAccepted"],
        message: "Accept the terms and the privacy notice to sign up",
      }),
    ]);
  });
});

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
