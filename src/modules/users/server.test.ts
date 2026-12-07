// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { SEED_USERS, SEED_VIEWER_ID } from "@/server/db/seed";
import { resetTestDb } from "@/server/db/test-db";

import {
  countPlayersByInstrument,
  getCurrentUser,
  getUserProfile,
  isEmailTaken,
  listUsers,
  removeInstrumentFromProfiles,
  reviewUser,
  setUserRole,
  updateUserProfile,
} from "./server";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: vi.fn(() => Promise.resolve(new Headers())),
}));
vi.mock("@/server/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

type Session = Awaited<ReturnType<typeof auth.api.getSession>>;

const signedInAs = (fields: {
  id: string;
  role: string;
  accountStatus: string;
}) =>
  vi
    .mocked(auth.api.getSession)
    .mockResolvedValue({ user: { name: "Someone", ...fields } } as Session);

const sorted = (ids: string[]) => ids.toSorted();

const viewerEmailVerified = async () => {
  const row = await db.query.user.findFirst({
    columns: { emailVerified: true },
    where: eq(user.id, SEED_VIEWER_ID),
  });
  return row?.emailVerified;
};

beforeEach(async () => {
  await resetTestDb(db);
  vi.mocked(auth.api.getSession).mockReset();
});

describe("getCurrentUser", () => {
  it("is undefined without a session", async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue(null);
    expect(await getCurrentUser()).toBeUndefined();
  });

  it("uses the stored role of an approved account", async () => {
    signedInAs({
      id: "user-tomas",
      role: "manager",
      accountStatus: "APPROVED",
    });
    expect(await getCurrentUser()).toEqual({
      id: "user-tomas",
      name: "Someone",
      role: "manager",
    });
  });

  it.each(["PENDING", "REJECTED", "BLOCKED"])(
    "treats a %s account as a guest",
    async (accountStatus) => {
      signedInAs({ id: "user-petra", role: "admin", accountStatus });
      await expect(getCurrentUser()).resolves.toMatchObject({
        role: "guest",
      });
    }
  );
});

describe("getUserProfile", () => {
  it("returns the user with the instruments on their profile", async () => {
    const profile = await getUserProfile(SEED_VIEWER_ID);
    expect(profile).toMatchObject({
      name: "Demo",
      surname: "Demovič",
      email: "demo@example.com",
      role: "admin",
      status: "APPROVED",
    });
    expect(sorted(profile?.instrumentIds ?? [])).toEqual(["bass", "guitar"]);
  });

  it("is undefined for an unknown id", async () => {
    expect(await getUserProfile("nobody")).toBeUndefined();
  });
});

describe("listUsers", () => {
  it("lists every account, oldest first, with their instruments", async () => {
    const users = await listUsers();
    expect(users).toHaveLength(SEED_USERS.length);
    expect(users.at(-1)).toMatchObject({ id: "user-lea", status: "PENDING" });
    expect(sorted(users.at(-1)?.instrumentIds ?? [])).toEqual([
      "keys",
      "vocals",
    ]);
  });
});

describe("updateUserProfile", () => {
  it("saves the names, a lowercased email and the new instruments", async () => {
    await updateUserProfile(SEED_VIEWER_ID, {
      name: "Dana",
      surname: "Nová",
      email: "Dana.Nova@Example.com",
      instrumentIds: ["drums"],
    });
    expect(await getUserProfile(SEED_VIEWER_ID)).toMatchObject({
      name: "Dana",
      surname: "Nová",
      email: "dana.nova@example.com",
      instrumentIds: ["drums"],
    });
  });

  it("unverifies a changed email and keeps an unchanged one verified", async () => {
    await db
      .update(user)
      .set({ emailVerified: true })
      .where(eq(user.id, SEED_VIEWER_ID));
    const profile = {
      name: "Demo",
      surname: "Demovič",
      instrumentIds: [],
    };

    await updateUserProfile(SEED_VIEWER_ID, {
      ...profile,
      email: "Demo@Example.com",
    });
    expect(await viewerEmailVerified()).toBe(true);

    await updateUserProfile(SEED_VIEWER_ID, {
      ...profile,
      email: "someone.else@example.com",
    });
    expect(await viewerEmailVerified()).toBe(false);
  });

  it("can clear all instruments", async () => {
    await updateUserProfile(SEED_VIEWER_ID, {
      name: "Demo",
      surname: "Demovič",
      email: "demo@example.com",
      instrumentIds: [],
    });
    await expect(getUserProfile(SEED_VIEWER_ID)).resolves.toMatchObject({
      instrumentIds: [],
    });
  });
});

describe("isEmailTaken", () => {
  it("finds another account's email, ignoring case", async () => {
    expect(await isEmailTaken("PETRA.D@mail.muni.cz", SEED_VIEWER_ID)).toBe(
      true
    );
  });

  it("does not count the user's own email", async () => {
    expect(await isEmailTaken("demo@example.com", SEED_VIEWER_ID)).toBe(false);
  });
});

describe("countPlayersByInstrument", () => {
  it("counts the profiles listing each instrument", async () => {
    const expected = new Map<string, number>();
    for (const id of SEED_USERS.flatMap((u) => u.instruments ?? [])) {
      expected.set(id, (expected.get(id) ?? 0) + 1);
    }
    expect(await countPlayersByInstrument()).toEqual(expected);
  });
});

describe("removeInstrumentFromProfiles", () => {
  it("takes the instrument off every profile and keeps the others", async () => {
    await removeInstrumentFromProfiles("bass");
    const counts = await countPlayersByInstrument();
    expect(counts.has("bass")).toBe(false);
    await expect(getUserProfile(SEED_VIEWER_ID)).resolves.toMatchObject({
      instrumentIds: ["guitar"],
    });
  });
});

describe("reviewUser", () => {
  it("approves a pending account and records who did it", async () => {
    await reviewUser(
      { userId: "user-petra", decision: "approve" },
      SEED_VIEWER_ID
    );
    const petra = await db.query.user.findFirst({
      where: eq(user.id, "user-petra"),
    });
    expect(petra).toMatchObject({
      accountStatus: "APPROVED",
      approvedBy: SEED_VIEWER_ID,
    });
    expect(petra?.approvedAt).toBeInstanceOf(Date);
  });

  it("rejects a pending account", async () => {
    await reviewUser(
      { userId: "user-filip", decision: "reject" },
      SEED_VIEWER_ID
    );
    await expect(getUserProfile("user-filip")).resolves.toMatchObject({
      status: "REJECTED",
    });
  });

  it("leaves an account that is not pending as it is", async () => {
    await reviewUser(
      { userId: "user-viktor", decision: "approve" },
      SEED_VIEWER_ID
    );
    await expect(getUserProfile("user-viktor")).resolves.toMatchObject({
      status: "REJECTED",
    });
  });
});

describe("setUserRole", () => {
  it("changes the stored role", async () => {
    await setUserRole({ userId: "user-lucie", role: "manager" });
    await expect(getUserProfile("user-lucie")).resolves.toMatchObject({
      role: "manager",
    });
  });
});
