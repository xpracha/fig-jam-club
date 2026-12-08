import { describe, expect, it } from "vitest";

import { consentFromSignUp } from "./consent";

const NOW = new Date("2026-12-08T10:00:00Z");

describe("consentFromSignUp (NFR-5)", () => {
  it("stamps the accepted terms with the server's time", () => {
    expect(
      consentFromSignUp(
        { termsAccepted: true, termsAcceptedAt: "2001-01-01T00:00:00Z" },
        NOW
      )
    ).toEqual({ termsAcceptedAt: NOW, photoConsent: false });
  });

  it("records the optional photo consent", () => {
    expect(
      consentFromSignUp({ termsAccepted: true, photoConsent: true }, NOW)
    ).toEqual({ termsAcceptedAt: NOW, photoConsent: true });
  });

  it("counts only a real true as a yes", () => {
    expect(
      consentFromSignUp({ termsAccepted: true, photoConsent: "yes" }, NOW)
        ?.photoConsent
    ).toBe(false);
    expect(consentFromSignUp({ termsAccepted: "true" }, NOW)).toBeUndefined();
  });

  it.each([undefined, null, {}, { termsAccepted: false }])(
    "has no consent without accepted terms (%o)",
    (body) => {
      expect(consentFromSignUp(body, NOW)).toBeUndefined();
    }
  );
});
