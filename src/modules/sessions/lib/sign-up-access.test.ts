import { describe, expect, it } from "vitest";

import { getSignUpAccess } from "./sign-up-access";

describe("getSignUpAccess", () => {
  it.each([
    [undefined, "signedOut"],
    ["guest", "guest"],
    ["member", "allowed"],
    ["manager", "allowed"],
    ["admin", "allowed"],
  ] as const)("%s while sign-ups are open → %s", (role, expected) => {
    expect(getSignUpAccess(role, "SIGNUPS_OPEN")).toBe(expected);
  });

  it.each(["DRAFT", "SIGNUPS_CLOSED", "FINISHED", "CANCELLED"] as const)(
    "%s → closed for everyone",
    (status) => {
      expect(getSignUpAccess(undefined, status)).toBe("closed");
      expect(getSignUpAccess("guest", status)).toBe("closed");
      expect(getSignUpAccess("admin", status)).toBe("closed");
    }
  );
});
