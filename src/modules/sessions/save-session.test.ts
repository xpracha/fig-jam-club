// @vitest-environment node
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/modules/users/server";
import type * as UsersServer from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { jamSession, slot, song, songSuggestion } from "@/server/db/schema";
import { resetTestDb } from "@/server/db/test-db";

import { createSessionAction, updateSessionAction } from "./actions";
import type { SessionFormInput } from "./schemas";
import { getEditableSession } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});
vi.mock("@/modules/users/server", async (importOriginal) => ({
  ...(await importOriginal<typeof UsersServer>()),
  getCurrentUser: vi.fn(),
}));

const MANAGER: CurrentUser = { id: "mock", name: "Demo", role: "manager" };
const MEMBER: CurrentUser = { id: "mock", name: "Demo", role: "member" };

// A summer date: Prague is UTC+2 then.
const FORM: SessionFormInput = {
  title: "Summer Jam",
  theme: "Beach songs",
  description: "",
  startsAt: "2027-07-01T19:00",
  venue: "FI MUNI, Room A318",
  listenerCapacity: 30,
  instrumentIds: ["vocals", "guitar", "bass"],
  setlist: [
    {
      songId: "song-valerie",
      title: "Valerie",
      artist: "Amy Winehouse",
      songKey: "Eb",
      bpm: 120,
      slotCount: 3,
    },
    {
      songId: "new-1",
      title: "Our Own Jam",
      artist: "FI-g House Band",
      genre: "Funk",
      slotCount: 3,
    },
  ],
};

beforeEach(async () => {
  await resetTestDb(db as Parameters<typeof resetTestDb>[0]);
  vi.mocked(getCurrentUser).mockResolvedValue(MANAGER);
});

const created = async (input: SessionFormInput = FORM) => {
  const result = await createSessionAction(input);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.id;
};

describe("createSessionAction", () => {
  it("saves a draft with its instruments, setlist and slots", async () => {
    const id = await created();

    const [row] = await db
      .select()
      .from(jamSession)
      .where(eq(jamSession.id, id));
    expect(row).toMatchObject({
      status: "DRAFT",
      managerId: "mock",
      venueShort: "A318",
      theme: "Beach songs",
      description: null,
      // 19:00 in Prague in summer is 17:00 UTC (NFR-7).
      startsAt: new Date("2027-07-01T17:00:00Z"),
    });

    const session = await getEditableSession(id);
    expect(session).toMatchObject({
      state: "DRAFT",
      startsAt: "2027-07-01T19:00",
    });
    expect(session?.instrumentIds.toSorted()).toEqual([
      "bass",
      "guitar",
      "vocals",
    ]);
    expect(session?.setlist).toEqual([
      expect.objectContaining({
        id: "song-valerie",
        songKey: "Eb",
        bpm: 120,
        slotCount: 3,
      }),
      expect.objectContaining({ title: "Our Own Jam", slotCount: 3 }),
    ]);
  });

  it("adds a manual song to the catalogue, without a suggestion", async () => {
    await created();

    const [added] = await db
      .select()
      .from(song)
      .where(eq(song.title, "Our Own Jam"));
    expect(added).toMatchObject({ artist: "FI-g House Band", genre: "Funk" });
    expect(
      await db.$count(
        songSuggestion,
        eq(songSuggestion.songId, added?.id ?? "")
      )
    ).toBe(0);
  });

  it("reuses a catalogue song entered manually again", async () => {
    const id = await created({
      ...FORM,
      setlist: [
        {
          songId: "new-2",
          title: "valerie",
          artist: "amy winehouse",
          slotCount: 0,
        },
      ],
    });

    const session = await getEditableSession(id);
    expect(session?.setlist.map((item) => item.id)).toEqual(["song-valerie"]);
  });

  it("rejects members and invalid input", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(MEMBER);
    expect(await createSessionAction(FORM)).toEqual({
      ok: false,
      error: "Unauthorized",
    });

    vi.mocked(getCurrentUser).mockResolvedValue(MANAGER);
    expect(
      await createSessionAction({ ...FORM, title: "", venue: "" })
    ).toEqual({
      ok: false,
      error: "Check the highlighted fields",
      fieldErrors: { title: "Title is required", venue: "Venue is required" },
    });
  });

  it("round-trips a winter start time", async () => {
    const id = await created({ ...FORM, startsAt: "2027-01-13T23:30" });

    const [row] = await db
      .select()
      .from(jamSession)
      .where(eq(jamSession.id, id));
    expect(row?.startsAt).toEqual(new Date("2027-01-13T22:30:00Z"));
    const session = await getEditableSession(id);
    expect(session?.startsAt).toBe("2027-01-13T23:30");
  });
});

describe("updateSessionAction", () => {
  it("saves details, order, key and tempo, and keeps existing slots", async () => {
    const before = await getEditableSession("funk-soul-jam");
    if (!before) {
      throw new Error("seed session missing");
    }
    const [first, second, ...rest] = before.setlist;
    if (!(first && second)) {
      throw new Error("seed setlist too short");
    }
    const reordered = [second, first, ...rest];
    const slotsBefore = await db.select().from(slot);

    const result = await updateSessionAction("funk-soul-jam", {
      ...FORM,
      title: "Funk & Soul Jam II",
      instrumentIds: before.instrumentIds,
      setlist: reordered.map((item) => ({
        ...item,
        songId: item.id,
        songKey: item === first ? "Gm" : item.songKey,
      })),
    });
    expect(result).toEqual({ ok: true, id: "funk-soul-jam" });

    const after = await getEditableSession("funk-soul-jam");
    expect(after?.title).toBe("Funk & Soul Jam II");
    expect(after?.setlist.map((item) => item.id)).toEqual(
      reordered.map((item) => item.id)
    );
    expect(after?.setlist[1]?.songKey).toBe("Gm");
    // Same slots (and their sign-ups) as before.
    expect(await db.select().from(slot)).toEqual(slotsBefore);
  });

  it("refuses to edit a finished session", async () => {
    const result = await updateSessionAction("welcome-jam", FORM);
    expect(result).toEqual({
      ok: false,
      error: "Finished and cancelled sessions can't be edited",
    });
  });
});
