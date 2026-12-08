import { describe, expect, it } from "vitest";

import {
  canManageSession,
  canManageSessions,
  canManageSongs,
  canOpenAdmin,
  canSignUp,
  canVote,
} from "./permissions";

describe("permissions", () => {
  it.each([
    [undefined, false, false],
    ["member", true, false],
    ["manager", true, true],
    ["admin", true, true],
  ] as const)("%s → vote %s, manage %s", (role, vote, manage) => {
    expect(canVote(role)).toBe(vote);
    expect(canSignUp(role)).toBe(vote);
    expect(canManageSessions(role)).toBe(manage);
    expect(canManageSongs(role)).toBe(manage);
  });
});

describe("canManageSession (JAM-11)", () => {
  const tomas = { id: "user-tomas", name: "Tomáš", role: "manager" } as const;

  it("lets a manager manage only the sessions they manage", () => {
    expect(canManageSession(tomas, "user-tomas")).toBe(true);
    expect(canManageSession(tomas, "user-hana")).toBe(false);
  });

  it("lets an admin manage every session, also one without a manager", () => {
    const admin = { ...tomas, role: "admin" } as const;
    expect(canManageSession(admin, "user-hana")).toBe(true);
    expect(canManageSession(admin, null)).toBe(true);
  });

  it("leaves a session without a manager to admins", () => {
    expect(canManageSession(tomas, null)).toBe(false);
  });

  it("refuses members, even as a session's recorded manager", () => {
    expect(canManageSession({ ...tomas, role: "member" }, "user-tomas")).toBe(
      false
    );
    expect(canManageSession(undefined, "user-tomas")).toBe(false);
  });
});

describe("canOpenAdmin", () => {
  it("opens the admin section to admins only", () => {
    expect(canOpenAdmin("admin")).toBe(true);
    expect(canOpenAdmin("manager")).toBe(false);
    expect(canOpenAdmin("member")).toBe(false);
    expect(canOpenAdmin(undefined)).toBe(false);
  });
});
