import { describe, expect, it } from "vitest";

import {
  canManageSessions,
  canManageSongs,
  canSeeDrafts,
  canSignUp,
  canVote,
  effectiveRole,
} from "./permissions";

describe("permissions", () => {
  it.each([
    [undefined, false, false],
    ["guest", false, false],
    ["member", true, false],
    ["manager", true, true],
    ["admin", true, true],
  ] as const)("%s → vote %s, manage %s", (role, vote, manage) => {
    expect(canVote(role)).toBe(vote);
    expect(canSignUp(role)).toBe(vote);
    expect(canManageSessions(role)).toBe(manage);
    expect(canSeeDrafts(role)).toBe(manage);
    expect(canManageSongs(role)).toBe(manage);
  });
});

describe("effectiveRole", () => {
  it.each([
    ["admin", "APPROVED", "admin"],
    ["manager", "APPROVED", "manager"],
    ["member", "APPROVED", "member"],
    ["admin", "PENDING", "guest"],
    ["member", "REJECTED", "guest"],
    ["manager", "BLOCKED", "guest"],
    ["superuser", "APPROVED", "guest"],
  ] as const)("%s + %s → %s", (role, status, expected) => {
    expect(effectiveRole(role, status)).toBe(expected);
  });
});
