// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionDetail } from "@/modules/sessions/server";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import {
  jamSession,
  listenerRegistration,
  songSuggestion,
} from "@/server/db/schema";
import { SEED_VIEWER_ID } from "@/server/db/seed";
import { resetTestDb } from "@/server/db/test-db";
import { sendEmails } from "@/server/email";

import {
  deleteOwnAccountAction,
  deleteUserAction,
  reviewUserAction,
  setUserRoleAction,
  signOutAction,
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
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));
vi.mock("@/server/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
      signOut: vi.fn(),
      sendVerificationEmail: vi.fn(),
    },
  },
}));
vi.mock("@/server/email", () => ({ sendEmails: vi.fn() }));
// after() needs a request; here its task runs at once.
vi.mock("next/server", () => ({ after: (task: () => unknown) => task() }));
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

  it("emails a verification link to a new address (AUTH-2)", async () => {
    vi.mocked(auth.api.sendVerificationEmail).mockClear();

    expect(
      await updateProfileAction({ ...profile, email: "Demo.New@example.com" })
    ).toEqual({ ok: true });
    expect(auth.api.sendVerificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { email: "Demo.New@example.com", callbackURL: "/profile" },
      })
    );
  });

  it("sends no verification link when the email stays the same", async () => {
    vi.mocked(auth.api.sendVerificationEmail).mockClear();

    await updateProfileAction({ ...profile, email: "DEMO@example.com" });

    expect(auth.api.sendVerificationEmail).not.toHaveBeenCalled();
  });

  it("keeps the saved profile when the verification email fails", async () => {
    vi.mocked(auth.api.sendVerificationEmail).mockRejectedValueOnce(
      new Error("Resend is down")
    );
    vi.spyOn(console, "error").mockImplementationOnce(() => {});

    expect(
      await updateProfileAction({ ...profile, email: "demo.new@example.com" })
    ).toEqual({ ok: true });
    await expect(getUserProfile(DEMO.id)).resolves.toMatchObject({
      email: "demo.new@example.com",
    });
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
  it("approves a pending registration and emails the person (AUTH-4)", async () => {
    vi.mocked(sendEmails).mockClear();
    const petra = await getUserProfile("user-petra");
    expect(
      await reviewUserAction({ userId: "user-petra", decision: "approve" })
    ).toEqual({ ok: true });
    await expect(getUserProfile("user-petra")).resolves.toMatchObject({
      status: "APPROVED",
    });
    expect(sendEmails).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({
        to: petra?.email,
        subject: "Your FI-g Jam Club account is approved",
      }),
    ]);
  });

  it("rejects a pending registration, deletes it and emails the person (AUTH-4)", async () => {
    vi.mocked(sendEmails).mockClear();
    const petra = await getUserProfile("user-petra");
    expect(
      await reviewUserAction({ userId: "user-petra", decision: "reject" })
    ).toEqual({ ok: true });
    await expect(getUserProfile("user-petra")).resolves.toBeUndefined();
    // The address was read before the account was deleted.
    expect(sendEmails).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({
        to: petra?.email,
        subject: "Your FI-g Jam Club registration was not approved",
      }),
    ]);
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

  it("refuses users who are not pending, without an email", async () => {
    vi.mocked(sendEmails).mockClear();
    expect(
      await reviewUserAction({ userId: "user-lucie", decision: "reject" })
    ).toEqual({ ok: false, error: "This registration is no longer pending" });
    expect(sendEmails).not.toHaveBeenCalled();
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

// Who plays a slot, as the session page shows it.
const playersOf = async (
  sessionId: string,
  song: string,
  instrument: string
) => {
  const session = await getSessionDetail(sessionId, DEMO);
  const slot = session?.setlist
    .find((item) => item.song.title === song)
    ?.slots.find((s) => s.instrument === instrument);
  return slot?.players.map((player) => player.id);
};

// Who attends: the first `capacity` listeners by position (LIST-3).
const attendingOf = async (sessionId: string) => {
  const session = await db.query.jamSession.findFirst({
    where: eq(jamSession.id, sessionId),
  });
  const rows = await db
    .select({ userId: listenerRegistration.userId })
    .from(listenerRegistration)
    .where(eq(listenerRegistration.sessionId, sessionId))
    .orderBy(asc(listenerRegistration.position));
  return rows.slice(0, session?.listenerCapacity).map((row) => row.userId);
};

describe("deleteUserAction (ADM-2)", () => {
  it("promotes the first substitute in the deleted player's slot", async () => {
    expect(await playersOf("funk-soul-jam", "Superstition", "Drums")).toEqual([
      "user-marek",
    ]);

    expect(await deleteUserAction({ userId: "user-marek" })).toEqual({
      ok: true,
    });

    await expect(getUserProfile("user-marek")).resolves.toBeUndefined();
    expect(await playersOf("funk-soul-jam", "Superstition", "Drums")).toEqual([
      "user-sofia",
    ]);
  });

  it("promotes the first waitlisted listener of a full session", async () => {
    expect(await attendingOf("acoustic-warm-up")).not.toContain(DEMO.id);

    expect(await deleteUserAction({ userId: "user-jakub" })).toEqual({
      ok: true,
    });

    expect(await attendingOf("acoustic-warm-up")).toEqual([
      "user-eva",
      "user-ninka",
      DEMO.id,
    ]);
  });

  it("keeps the deleted user's song suggestions and managed sessions", async () => {
    expect(await deleteUserAction({ userId: "user-lucie" })).toEqual({
      ok: true,
    });
    expect(await deleteUserAction({ userId: "user-hana" })).toEqual({
      ok: true,
    });

    const creep = await db.query.songSuggestion.findFirst({
      where: eq(songSuggestion.songId, "song-creep"),
    });
    expect(creep).toMatchObject({ suggestedBy: null });
    await expect(
      db.query.jamSession.findFirst({
        where: eq(jamSession.id, "acoustic-warm-up"),
      })
    ).resolves.toMatchObject({ managerId: null });
  });

  it("is admin-only", async () => {
    loggedInAs(MEMBER);
    expect(await deleteUserAction({ userId: "user-jakub" })).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    await expect(getUserProfile("user-jakub")).resolves.toBeDefined();
  });

  it("does not let an admin delete themselves from the list", async () => {
    expect(await deleteUserAction({ userId: DEMO.id })).toEqual({
      ok: false,
      error: "Delete your own account from your profile",
    });
    await expect(getUserProfile(DEMO.id)).resolves.toBeDefined();
  });

  it("refuses an unknown user", async () => {
    expect(await deleteUserAction({ userId: "nobody" })).toEqual({
      ok: false,
      error: "User not found",
    });
  });
});

describe("deleteOwnAccountAction (AUTH-5)", () => {
  it("deletes the signed-in user's account and logs them out", async () => {
    loggedInAs(MEMBER);

    expect(await deleteOwnAccountAction()).toEqual({ ok: true });

    await expect(getUserProfile(MEMBER.id)).resolves.toBeUndefined();
    expect(auth.api.signOut).toHaveBeenCalled();
  });

  it("lets a pending account delete itself", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(undefined);
    vi.mocked(getSignedInUser).mockResolvedValue({
      id: "user-petra",
      name: "Petra",
      status: "PENDING",
    });

    expect(await deleteOwnAccountAction()).toEqual({ ok: true });
    await expect(getUserProfile("user-petra")).resolves.toBeUndefined();
  });

  it("keeps the last admin", async () => {
    await setUserRoleAction({ userId: "user-ninka", role: "member" });

    expect(await deleteOwnAccountAction()).toEqual({
      ok: false,
      error: "You're the only admin. Make someone else an admin first.",
    });
    await expect(getUserProfile(DEMO.id)).resolves.toBeDefined();
  });

  it("refuses a signed-out visitor", async () => {
    loggedInAs(undefined);
    expect(await deleteOwnAccountAction()).toEqual({
      ok: false,
      error: "Unauthorized",
    });
  });
});

describe("signOutAction", () => {
  it("logs the user out", async () => {
    expect(await signOutAction()).toEqual({ ok: true });
    expect(auth.api.signOut).toHaveBeenCalled();
  });

  it("reports a failed log out", async () => {
    vi.mocked(auth.api.signOut).mockRejectedValueOnce(new Error("boom"));

    expect(await signOutAction()).toEqual({
      ok: false,
      error: "Could not log out",
    });
  });
});
