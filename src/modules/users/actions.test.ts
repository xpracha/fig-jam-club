// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/server/db";
import { SEED_VIEWER_ID } from "@/server/db/seed";
import { resetTestDb } from "@/server/db/test-db";

import {
  reviewUserAction,
  setUserRoleAction,
  updateProfileAction,
} from "./actions";
import {
  getCurrentUser,
  getSignedInUser,
  getUserProfile,
  isEmailTaken,
} from "./server";
import type * as UsersServer from "./server";
import type { CurrentUser } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});
vi.mock("./server", async (importOriginal) => {
  const original = await importOriginal<typeof UsersServer>();
  return {
    ...original,
    getCurrentUser: vi.fn(),
    getSignedInUser: vi.fn(),
    isEmailTaken: vi.fn(original.isEmailTaken),
  };
});

const DEMO: CurrentUser = { id: SEED_VIEWER_ID, name: "Demo", role: "admin" };
const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };

const loggedInAs = (user: CurrentUser | undefined) => {
  vi.mocked(getCurrentUser).mockResolvedValue(user);
  vi.mocked(getSignedInUser).mockResolvedValue(
    user && { ...user, status: "APPROVED" }
  );
};

beforeEach(async () => {
  await resetTestDb(db);
  loggedInAs(DEMO);
});

const profile = {
  name: "Demo",
  surname: "Renamed",
  email: "demo@example.com",
  instrumentIds: ["guitar"],
};

describe("updateProfileAction", () => {
  it("saves the signed-in user's profile", async () => {
    expect(await updateProfileAction(profile)).toEqual({ ok: true });
    expect(await getUserProfile(DEMO.id)).toMatchObject(profile);
  });

  it("lets a pending account edit its profile (AUTH-3)", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(undefined);
    vi.mocked(getSignedInUser).mockResolvedValue({
      id: "user-petra",
      name: "Petra",
      status: "PENDING",
    });

    expect(
      await updateProfileAction({ ...profile, email: "petra@example.com" })
    ).toEqual({ ok: true });
    expect(await getUserProfile("user-petra")).toMatchObject({
      surname: "Renamed",
      status: "PENDING",
    });
  });

  it("rejects anonymous visitors", async () => {
    loggedInAs(undefined);
    expect(await updateProfileAction(profile)).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    await expect(getUserProfile(DEMO.id)).resolves.toMatchObject({
      surname: "Demovič",
    });
  });

  it("rejects an email another account uses", async () => {
    expect(
      await updateProfileAction({ ...profile, email: "lucie.p@mail.muni.cz" })
    ).toEqual({
      ok: false,
      error: "This email is already used by another account",
    });
  });

  it("rejects a taken email even when the early check missed it", async () => {
    vi.mocked(isEmailTaken).mockResolvedValueOnce(false);
    expect(
      await updateProfileAction({ ...profile, email: "lucie.p@mail.muni.cz" })
    ).toEqual({
      ok: false,
      error: "This email is already used by another account",
    });
  });

  it("rejects unknown instruments and drops removed ones", async () => {
    expect(
      await updateProfileAction({ ...profile, instrumentIds: ["theremin"] })
    ).toEqual({ ok: false, error: "Pick instruments from the list" });

    expect(
      await updateProfileAction({
        ...profile,
        instrumentIds: ["guitar", "violin"],
      })
    ).toEqual({ ok: true });
    await expect(getUserProfile(DEMO.id)).resolves.toMatchObject({
      instrumentIds: ["guitar"],
    });
  });

  it("requires a surname", async () => {
    expect(await updateProfileAction({ ...profile, surname: " " })).toEqual({
      ok: false,
      error: "Invalid input",
    });
  });
});

describe("reviewUserAction", () => {
  it("approves a pending registration", async () => {
    expect(
      await reviewUserAction({ userId: "user-petra", decision: "approve" })
    ).toEqual({ ok: true });
    await expect(getUserProfile("user-petra")).resolves.toMatchObject({
      status: "APPROVED",
    });
  });

  it("is admin-only", async () => {
    loggedInAs(MEMBER);
    expect(
      await reviewUserAction({ userId: "user-petra", decision: "approve" })
    ).toEqual({ ok: false, error: "Unauthorized" });
    await expect(getUserProfile("user-petra")).resolves.toMatchObject({
      status: "PENDING",
    });
  });

  it("refuses users who are not pending", async () => {
    expect(
      await reviewUserAction({ userId: "user-lucie", decision: "reject" })
    ).toEqual({ ok: false, error: "This registration is no longer pending" });
  });
});

describe("setUserRoleAction", () => {
  it("changes another user's role", async () => {
    expect(
      await setUserRoleAction({ userId: "user-lucie", role: "manager" })
    ).toEqual({ ok: true });
    await expect(getUserProfile("user-lucie")).resolves.toMatchObject({
      role: "manager",
    });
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
    await expect(getUserProfile(DEMO.id)).resolves.toMatchObject({
      role: "admin",
    });
  });

  it("does not assign a role that doesn't exist", async () => {
    expect(
      await setUserRoleAction({ userId: "user-lucie", role: "guest" })
    ).toEqual({ ok: false, error: "Invalid input" });
  });

  it("refuses an unknown user", async () => {
    expect(
      await setUserRoleAction({ userId: "nobody", role: "member" })
    ).toEqual({ ok: false, error: "User not found" });
  });
});
