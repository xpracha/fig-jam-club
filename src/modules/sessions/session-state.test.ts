// @vitest-environment node
import { eq, inArray } from "drizzle-orm";
import { updateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/modules/users/server";
import type * as UsersServer from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import {
  jamSession,
  listenerRegistration,
  performerSignup,
  setlistItem,
  slot,
} from "@/server/db/schema";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";
import { sendEmails } from "@/server/email";

import { changeSessionStateAction } from "./actions";
import {
  changeSessionState,
  getSessionDetail,
  PAST_SESSIONS_TAG,
} from "./server";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
vi.mock("@/server/email", () => ({ sendEmails: vi.fn() }));
// after() needs a request; here its task runs at once.
vi.mock("next/server", () => ({ after: (task: () => unknown) => task() }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});
vi.mock("@/modules/users/server", async (importOriginal) => ({
  ...(await importOriginal<typeof UsersServer>()),
  getCurrentUser: vi.fn(),
}));

// Tomáš manages Funk & Soul Jam and the drafts; Hana the Welcome Jam.
const MANAGER: CurrentUser = {
  id: "user-tomas",
  name: "Tomáš",
  role: "manager",
};
const HANA: CurrentUser = { id: "user-hana", name: "Hana", role: "manager" };
const ADMIN: CurrentUser = { id: "mock", name: "Demo", role: "admin" };
const MEMBER: CurrentUser = { id: "mock", name: "Demo", role: "member" };

const statusOf = async (id: string) => {
  const [row] = await db.select().from(jamSession).where(eq(jamSession.id, id));
  return row?.status;
};

const signupsOf = (sessionId: string) => {
  const items = db
    .select({ id: setlistItem.id })
    .from(setlistItem)
    .where(eq(setlistItem.sessionId, sessionId));
  const slots = db
    .select({ id: slot.id })
    .from(slot)
    .where(inArray(slot.setlistItemId, items));
  return db
    .select()
    .from(performerSignup)
    .where(inArray(performerSignup.slotId, slots));
};

const sentEmails = () =>
  vi.mocked(sendEmails).mock.calls.flatMap(([emails]) => emails);

beforeEach(async () => {
  vi.clearAllMocks();
  await resetTestDb(db as Parameters<typeof resetTestDb>[0]);
  vi.mocked(getCurrentUser).mockResolvedValue(MANAGER);
});

describe("changeSessionStateAction", () => {
  it("publishes a draft and closes sign-ups", async () => {
    expect(
      await changeSessionStateAction({
        id: "movie-soundtracks",
        action: "publish",
      })
    ).toEqual({ ok: true, state: "SIGNUPS_OPEN" });
    expect(
      await changeSessionStateAction({
        id: "movie-soundtracks",
        action: "closeSignups",
      })
    ).toEqual({ ok: true, state: "SIGNUPS_CLOSED" });
    expect(await statusOf("movie-soundtracks")).toBe("SIGNUPS_CLOSED");
  });

  it("refuses changes the state doesn't allow, and members", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(HANA);
    expect(
      await changeSessionStateAction({ id: "welcome-jam", action: "publish" })
    ).toEqual({
      ok: false,
      error: "This change isn't possible in the session's state",
    });

    vi.mocked(getCurrentUser).mockResolvedValue(MEMBER);
    expect(
      await changeSessionStateAction({ id: "funk-soul-jam", action: "cancel" })
    ).toEqual({ ok: false, error: "Unauthorized" });
    expect(await statusOf("funk-soul-jam")).toBe("SIGNUPS_OPEN");
  });

  it("refuses a manager who doesn't manage the session (JAM-11)", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(HANA);

    expect(
      await changeSessionStateAction({ id: "funk-soul-jam", action: "cancel" })
    ).toEqual({ ok: false, error: "Unauthorized" });
    expect(
      await changeSessionStateAction({
        id: "movie-soundtracks",
        action: "publish",
      })
    ).toEqual({ ok: false, error: "Unauthorized" });
    expect(await statusOf("funk-soul-jam")).toBe("SIGNUPS_OPEN");
    expect(await statusOf("movie-soundtracks")).toBe("DRAFT");
  });

  it("lets an admin change any session (JAM-11)", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ADMIN);

    expect(
      await changeSessionStateAction({
        id: "movie-soundtracks",
        action: "publish",
      })
    ).toEqual({ ok: true, state: "SIGNUPS_OPEN" });
  });

  it("finishes a session only after it starts", async () => {
    await expect(
      changeSessionState("funk-soul-jam", "finish", TEST_NOW)
    ).rejects.toThrow("A session can be finished only after it starts");
    const later = new Date(TEST_NOW.getTime() + 30 * 24 * 60 * 60 * 1000);
    expect(await changeSessionState("funk-soul-jam", "finish", later)).toBe(
      "FINISHED"
    );
  });

  it("expires the cached past sessions when a session finishes", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ADMIN);
    vi.mocked(updateTag).mockClear();

    await changeSessionStateAction({ id: "funk-soul-jam", action: "cancel" });
    expect(updateTag).not.toHaveBeenCalled();

    // Started three weeks before the seed's "now".
    expect(
      await changeSessionStateAction({ id: "beginners-jam", action: "finish" })
    ).toEqual({ ok: true, state: "FINISHED" });
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(PAST_SESSIONS_TAG);
  });

  it("deletes a draft for good", async () => {
    expect(
      await changeSessionStateAction({
        id: "movie-soundtracks",
        action: "cancel",
      })
    ).toEqual({ ok: true, state: null });
    expect(await statusOf("movie-soundtracks")).toBeUndefined();
    expect(
      await db
        .select()
        .from(setlistItem)
        .where(eq(setlistItem.sessionId, "movie-soundtracks"))
    ).toEqual([]);
  });

  it("cancels a published session: setlist deleted, everyone signed out and emailed (JAM-9)", async () => {
    const performers = await signupsOf("funk-soul-jam");
    const listeners = await db
      .select()
      .from(listenerRegistration)
      .where(eq(listenerRegistration.sessionId, "funk-soul-jam"));
    expect(performers.length).toBeGreaterThan(0);

    expect(
      await changeSessionStateAction({ id: "funk-soul-jam", action: "cancel" })
    ).toEqual({ ok: true, state: "CANCELLED" });

    expect(await statusOf("funk-soul-jam")).toBe("CANCELLED");
    expect(await signupsOf("funk-soul-jam")).toEqual([]);
    // A cancelled session has no setlist; its slots went with it.
    expect(
      await db.$count(setlistItem, eq(setlistItem.sessionId, "funk-soul-jam"))
    ).toBe(0);
    expect(
      await db.$count(
        slot,
        inArray(
          slot.id,
          performers.map((p) => p.slotId)
        )
      )
    ).toBe(0);
    expect(
      await db
        .select()
        .from(listenerRegistration)
        .where(eq(listenerRegistration.sessionId, "funk-soul-jam"))
    ).toEqual([]);

    // One email per person, however many places they held.
    const people = new Set(
      [...performers, ...listeners].map((row) => row.userId)
    );
    const emails = sentEmails();
    expect(emails).toHaveLength(people.size);
    expect(emails[0]).toMatchObject({
      subject: "Funk & Soul Jam is cancelled",
    });
  });

  it("hides a cancelled session's setlist but keeps the page", async () => {
    await changeSessionState("funk-soul-jam", "cancel", TEST_NOW);

    const detail = await getSessionDetail("funk-soul-jam", ADMIN);
    expect(detail).toMatchObject({ status: "CANCELLED", setlist: [] });
  });
});
