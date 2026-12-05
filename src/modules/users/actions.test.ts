import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reviewUserAction,
  setUserRoleAction,
  updateProfileAction,
} from "./actions";
import { MOCK_USERS } from "./mock";
import { getCurrentUser } from "./server";
import type * as UsersServer from "./server";
import type { CurrentUser, UserRecord } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("./server", async (importOriginal) => ({
  ...(await importOriginal<typeof UsersServer>()),
  getCurrentUser: vi.fn(),
}));

const DEMO: CurrentUser = { id: "mock", name: "Demo", role: "admin" };
const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };

const loggedInAs = (user: CurrentUser | undefined) =>
  vi.mocked(getCurrentUser).mockResolvedValue(user);

const originalUsers = MOCK_USERS.map((u) => ({ ...u }));
beforeEach(() => {
  loggedInAs(DEMO);
});
afterEach(() => {
  MOCK_USERS.splice(
    0,
    MOCK_USERS.length,
    ...originalUsers.map((u) => ({ ...u }))
  );
  vi.clearAllMocks();
});

const byId = (id: string) => MOCK_USERS.find((u) => u.id === id) as UserRecord;
const demo = () => byId(DEMO.id);

const profile = {
  name: "Demo Renamed",
  email: "demo@example.com",
  instrumentIds: ["guitar"],
};

describe("updateProfileAction", () => {
  it("saves the signed-in user's profile", async () => {
    expect(await updateProfileAction(profile)).toEqual({ ok: true });
    expect(demo()).toMatchObject(profile);
  });

  it("rejects anonymous visitors", async () => {
    loggedInAs(undefined);
    expect(await updateProfileAction(profile)).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    expect(demo().name).toBe("Demo");
  });

  it("rejects unknown instruments", async () => {
    expect(
      await updateProfileAction({ ...profile, instrumentIds: ["theremin"] })
    ).toEqual({ ok: false, error: "Pick instruments from the list" });
    expect(demo().instrumentIds).toEqual(["guitar", "bass"]);
  });

  it("drops removed instruments a stale form still sends", async () => {
    expect(
      await updateProfileAction({
        ...profile,
        instrumentIds: ["guitar", "violin"],
      })
    ).toEqual({ ok: true });
    expect(demo()).toMatchObject(profile);
  });

  it("rejects the same instrument twice", async () => {
    expect(
      await updateProfileAction({
        ...profile,
        instrumentIds: ["guitar", "guitar"],
      })
    ).toEqual({ ok: false, error: "Invalid input" });
  });
});

describe("reviewUserAction", () => {
  it("approves a pending registration", async () => {
    expect(
      await reviewUserAction({ userId: "user-petra", decision: "approve" })
    ).toEqual({ ok: true });
    expect(byId("user-petra").status).toBe("APPROVED");
  });

  it("is admin-only", async () => {
    loggedInAs(MEMBER);
    expect(
      await reviewUserAction({ userId: "user-petra", decision: "approve" })
    ).toEqual({ ok: false, error: "Unauthorized" });
    expect(byId("user-petra").status).toBe("PENDING");
  });

  it("refuses users who are not pending", async () => {
    expect(
      await reviewUserAction({ userId: "user-lucie", decision: "reject" })
    ).toMatchObject({ ok: false });
    expect(byId("user-lucie").status).toBe("APPROVED");
  });
});

describe("setUserRoleAction", () => {
  it("changes another user's role", async () => {
    expect(
      await setUserRoleAction({ userId: "user-lucie", role: "manager" })
    ).toEqual({ ok: true });
    expect(byId("user-lucie").role).toBe("manager");
  });

  it("is admin-only", async () => {
    loggedInAs(MEMBER);
    expect(
      await setUserRoleAction({ userId: "user-jakub", role: "admin" })
    ).toEqual({ ok: false, error: "Unauthorized" });
  });

  it("does not let admins change their own role", async () => {
    expect(
      await setUserRoleAction({ userId: DEMO.id, role: "member" })
    ).toEqual({ ok: false, error: "You can't change your own role" });
    expect(demo().role).toBe("admin");
  });

  it("does not assign the guest role", async () => {
    expect(
      await setUserRoleAction({ userId: "user-lucie", role: "guest" })
    ).toEqual({ ok: false, error: "Invalid input" });
  });
});
