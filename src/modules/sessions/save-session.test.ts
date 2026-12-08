// @vitest-environment node
import { and, asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getSongAgenda } from "@/modules/songs/server";
import { getCurrentUser } from "@/modules/users/server";
import type * as UsersServer from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import {
  instrumentCategory,
  jamSession,
  listenerRegistration,
  performerSignup,
  setlistItem,
  slot,
  song,
  songSuggestion,
  songVote,
} from "@/server/db/schema";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";
import { sendEmails } from "@/server/email";

import { createSessionAction, updateSessionAction } from "./actions";
import { countSignOuts } from "./lib/sign-outs";
import type { SessionFormInput } from "./schemas";
import { changeSessionState, getEditableSession } from "./server";
import type { EditableSession } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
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

// Tomáš manages Funk & Soul Jam, Hana the Acoustic Warm-up and Welcome Jam.
const MANAGER: CurrentUser = {
  id: "user-tomas",
  name: "Tomáš",
  role: "manager",
};
const HANA: CurrentUser = { id: "user-hana", name: "Hana", role: "manager" };
const ADMIN: CurrentUser = { id: "mock", name: "Demo", role: "admin" };
const MEMBER: CurrentUser = { id: "mock", name: "Demo", role: "member" };

// A summer date: Prague is UTC+2 then.
const FORM: SessionFormInput = {
  title: "Summer Jam",
  theme: "Beach songs",
  description: "",
  startsAt: "2027-07-01T19:00",
  venue: "FI MUNI, Room A318",
  listenerCapacity: 30,
  setlist: [
    {
      source: "song",
      songId: "song-valerie",
      title: "Valerie",
      artist: "Amy Winehouse",
      songKey: "Eb",
      bpm: 120,
      slots: [
        { categoryId: "vocals", capacity: 2 },
        { categoryId: "guitar", capacity: 1 },
      ],
    },
    {
      source: "manual",
      title: "Our Own Jam",
      artist: "FI-g House Band",
      genre: "Funk",
      slots: [],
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
  it("saves a draft with its setlist and exactly the slots each song lists", async () => {
    const id = await created();

    const [row] = await db
      .select()
      .from(jamSession)
      .where(eq(jamSession.id, id));
    expect(row).toMatchObject({
      status: "DRAFT",
      managerId: "user-tomas",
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
    expect(session?.setlist).toEqual([
      expect.objectContaining({
        id: "song-valerie",
        songKey: "Eb",
        bpm: 120,
        slots: [
          { categoryId: "vocals", capacity: 2, signedUp: 0 },
          { categoryId: "guitar", capacity: 1, signedUp: 0 },
        ],
      }),
      expect.objectContaining({ title: "Our Own Jam", slots: [] }),
    ]);
  });

  it("adds a manual song to the club's songs, without a suggestion", async () => {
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

  it("reuses a club song entered manually again", async () => {
    const id = await created({
      ...FORM,
      setlist: [
        {
          source: "manual",
          title: "valerie",
          artist: "amy winehouse",
          slots: [],
        },
      ],
    });

    const session = await getEditableSession(id);
    expect(session?.setlist.map((item) => item.id)).toEqual(["song-valerie"]);
  });

  it("adds a music catalog track with the data looked up on the server, without a suggestion (NFR-2)", async () => {
    const id = await created({
      ...FORM,
      setlist: [
        {
          source: "catalog",
          externalId: "92734438",
          // What the browser sends is shown only; the server looks it up again.
          title: "Not the real title",
          artist: "Nobody",
          slots: [],
        },
      ],
    });

    const session = await getEditableSession(id);
    expect(session?.setlist).toEqual([
      expect.objectContaining({
        title: "Uptown Funk",
        artist: "Mark Ronson, Bruno Mars",
        externalId: "92734438",
      }),
    ]);
    const songId = session?.setlist[0]?.id ?? "";
    expect(
      await db.$count(songSuggestion, eq(songSuggestion.songId, songId))
    ).toBe(0);
  });

  it("reuses the club's song for a catalog track it already has", async () => {
    // "Get Lucky" (Deezer 67238735) is the seed's song-get-lucky.
    const id = await created({
      ...FORM,
      setlist: [
        {
          source: "catalog",
          externalId: "67238735",
          title: "Get Lucky",
          artist: "Daft Punk",
          slots: [],
        },
      ],
    });

    const session = await getEditableSession(id);
    expect(session?.setlist.map((item) => item.id)).toEqual(["song-get-lucky"]);
    expect(await db.$count(song, eq(song.externalId, "67238735"))).toBe(1);
  });

  it("refuses a catalog track the catalog doesn't know, saving nothing", async () => {
    const sessionsBefore = await db.$count(jamSession);
    expect(
      await createSessionAction({
        ...FORM,
        setlist: [
          {
            source: "catalog",
            externalId: "404",
            title: "Ghost Track",
            artist: "Nobody",
            slots: [],
          },
        ],
      })
    ).toEqual({ ok: false, error: "“Ghost Track” wasn't found on Deezer" });
    expect(await db.$count(jamSession)).toBe(sessionsBefore);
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

// Acoustic Warm-up has room for 3: Jakub, Eva and Ninka attend, the viewer
// and Matej wait.
const listenersOf = async (sessionId: string) => {
  const rows = await db
    .select({ userId: listenerRegistration.userId })
    .from(listenerRegistration)
    .where(eq(listenerRegistration.sessionId, sessionId))
    .orderBy(
      asc(listenerRegistration.position),
      asc(listenerRegistration.createdAt)
    );
  return rows.map(({ userId }) => userId);
};

const withCapacity = async (listenerCapacity: number) => {
  vi.mocked(getCurrentUser).mockResolvedValue(HANA);
  const before = await getEditableSession("acoustic-warm-up");
  if (!before) {
    throw new Error("seed session missing");
  }
  return updateSessionAction("acoustic-warm-up", {
    ...FORM,
    listenerCapacity,
    setlist: before.setlist.map((item) => ({
      ...item,
      source: "song" as const,
      songId: item.id,
    })),
  });
};

// rename — saves the session with a new title and an empty setlist
const rename = (id: string) =>
  updateSessionAction(id, { ...FORM, setlist: [], title: "Renamed" });

const titleOf = async (id: string) => {
  const [row] = await db.select().from(jamSession).where(eq(jamSession.id, id));
  return row?.title;
};

describe("who may save a session (JAM-11)", () => {
  it("refuses a manager who doesn't manage the session", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(HANA);

    expect(await rename("funk-soul-jam")).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    expect(await titleOf("funk-soul-jam")).toBe("Funk & Soul Jam");
  });

  it("lets the session's manager save it", async () => {
    expect(await rename("funk-soul-jam")).toEqual({
      ok: true,
      id: "funk-soul-jam",
    });
    expect(await titleOf("funk-soul-jam")).toBe("Renamed");
  });

  it("lets an admin save any session", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ADMIN);

    expect(await rename("acoustic-warm-up")).toEqual({
      ok: true,
      id: "acoustic-warm-up",
    });
  });

  it("leaves a session whose manager was deleted to admins", async () => {
    await db
      .update(jamSession)
      .set({ managerId: null })
      .where(eq(jamSession.id, "funk-soul-jam"));

    expect(await rename("funk-soul-jam")).toEqual({
      ok: false,
      error: "Unauthorized",
    });
    vi.mocked(getCurrentUser).mockResolvedValue(ADMIN);
    expect(await rename("funk-soul-jam")).toMatchObject({ ok: true });
  });

  it("answers an unknown session like someone else's", async () => {
    expect(await rename("no-such-jam")).toEqual({
      ok: false,
      error: "Unauthorized",
    });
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
      setlist: reordered.map((item) => ({
        ...item,
        source: "song" as const,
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
    // Positions are rewritten without gaps (the unique index allows no clash
    // on the way there).
    const positions = await db
      .select({ position: setlistItem.position })
      .from(setlistItem)
      .where(eq(setlistItem.sessionId, "funk-soul-jam"))
      .orderBy(asc(setlistItem.position));
    expect(positions.map(({ position }) => position)).toEqual(
      reordered.map((_, index) => index + 1)
    );
  });

  it("signs out the listeners over a lowered capacity; the waitlist keeps its place", async () => {
    expect(await withCapacity(2)).toEqual({ ok: true, id: "acoustic-warm-up" });
    expect(await listenersOf("acoustic-warm-up")).toEqual([
      "user-jakub",
      "user-eva",
      "mock",
      "user-matej",
    ]);
  });

  it("signs nobody out when the capacity goes up", async () => {
    const before = await listenersOf("acoustic-warm-up");
    expect(await withCapacity(4)).toEqual({ ok: true, id: "acoustic-warm-up" });
    expect(await listenersOf("acoustic-warm-up")).toEqual(before);
  });

  it("refuses to edit a finished session", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(HANA);
    const result = await updateSessionAction("welcome-jam", FORM);
    expect(result).toEqual({
      ok: false,
      error: "Finished and cancelled sessions can't be edited",
    });
  });
});

// TAKE_ON_ME — a suggested song on no setlist, with its author's vote
const TAKE_ON_ME: SessionFormInput["setlist"][number] = {
  source: "song",
  songId: "song-take-on-me",
  title: "Take On Me",
  artist: "a-ha",
  slots: [],
};

const isSuggested = async (songId: string) =>
  (await db.$count(songSuggestion, eq(songSuggestion.songId, songId))) === 1;

describe("suggestions of setlist songs (SONG-6)", () => {
  it("keeps the suggestion of a song on a draft's setlist", async () => {
    await created({ ...FORM, setlist: [TAKE_ON_ME] });

    expect(await isSuggested("song-take-on-me")).toBe(true);
    const candidates = await getSongAgenda();
    expect(candidates.map((candidate) => candidate.id)).toContain(
      "song-take-on-me"
    );
  });

  it("removes the suggestions and votes of the setlist's songs on publishing", async () => {
    const id = await created({ ...FORM, setlist: [TAKE_ON_ME] });
    const votesBefore = await db.$count(songVote);

    await changeSessionState(id, "publish", TEST_NOW);

    expect(await isSuggested("song-take-on-me")).toBe(false);
    // Lucie's own upvote went with it; the song stays as the club's copy.
    expect(await db.$count(songVote)).toBe(votesBefore - 1);
    expect(await db.$count(song, eq(song.id, "song-take-on-me"))).toBe(1);
    // Suggestions on no setlist keep theirs.
    expect(await isSuggested("song-dreams")).toBe(true);
    const candidates = await getSongAgenda();
    expect(candidates.map((candidate) => candidate.id)).not.toContain(
      "song-take-on-me"
    );
  });

  it("removes the suggestion of a song added to a published setlist", async () => {
    const id = await created();
    await changeSessionState(id, "publish", TEST_NOW);
    expect(await isSuggested("song-take-on-me")).toBe(true);

    const result = await updateSessionAction(id, {
      ...FORM,
      setlist: [...FORM.setlist, TAKE_ON_ME],
    });

    expect(result).toEqual({ ok: true, id });
    expect(await isSuggested("song-take-on-me")).toBe(false);
  });

  it("keeps the suggestion of a song added to a draft on saving", async () => {
    const id = await created();

    await updateSessionAction(id, {
      ...FORM,
      setlist: [...FORM.setlist, TAKE_ON_ME],
    });

    expect(await isSuggested("song-take-on-me")).toBe(true);
  });

  it("keeps the suggestions when a session that already started is saved (SONG-7)", async () => {
    const past = { ...FORM, startsAt: "2026-01-15T19:00" };
    const id = await created(past);
    await db
      .update(jamSession)
      .set({ status: "SIGNUPS_CLOSED" })
      .where(eq(jamSession.id, id));

    const result = await updateSessionAction(id, {
      ...past,
      setlist: [...past.setlist, TAKE_ON_ME],
    });

    expect(result).toEqual({ ok: true, id });
    expect(await isSuggested("song-take-on-me")).toBe(true);
  });
});

// formOf — the editor's form for a loaded session, as the editor would send it
const formOf = (session: EditableSession): SessionFormInput => ({
  title: session.title,
  theme: session.theme,
  description: session.description,
  startsAt: session.startsAt,
  venue: session.venue,
  listenerCapacity: session.listenerCapacity,
  setlist: session.setlist.map(({ id, ...item }) => ({
    ...item,
    source: "song" as const,
    songId: id,
  })),
});

// withSlot — the form with one song's slot added, resized or (capacity null) removed
const withSlot = (
  form: SessionFormInput,
  songId: string,
  categoryId: string,
  capacity: number | null
): SessionFormInput => ({
  ...form,
  setlist: form.setlist.map((item) => {
    if (item.source !== "song" || item.songId !== songId) {
      return item;
    }
    const others = item.slots.filter((s) => s.categoryId !== categoryId);
    return {
      ...item,
      slots: capacity === null ? others : [...others, { categoryId, capacity }],
    };
  }),
});

// saveFunkSoulJam — saves Funk & Soul Jam (published) with one slot changed
const saveFunkSoulJam = async (
  songId: string,
  categoryId: string,
  capacity: number | null
) => {
  const before = await getEditableSession("funk-soul-jam");
  if (!before) {
    throw new Error("seed session missing");
  }
  return updateSessionAction(
    "funk-soul-jam",
    withSlot(formOf(before), songId, categoryId, capacity)
  );
};

// queueOf — a Funk & Soul Jam slot's sign-ups in queue order
const queueOf = async (songId: string, categoryId: string) => {
  const rows = await db
    .select({ userId: performerSignup.userId })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .where(
      and(
        eq(setlistItem.sessionId, "funk-soul-jam"),
        eq(setlistItem.songId, songId),
        eq(slot.categoryId, categoryId)
      )
    )
    .orderBy(asc(performerSignup.position), asc(performerSignup.createdAt));
  return rows.map(({ userId }) => userId);
};

// slotsOf — a Funk & Soul Jam song's slots as the editor loads them
const slotsOf = async (songId: string) => {
  const session = await getEditableSession("funk-soul-jam");
  return session?.setlist
    .find((item) => item.id === songId)
    ?.slots.map(({ categoryId, capacity }) => ({ categoryId, capacity }));
};

const sentEmails = () =>
  vi.mocked(sendEmails).mock.calls.flatMap(([emails]) => emails);

describe("slots per song (JAM-3)", () => {
  beforeEach(() => {
    vi.mocked(sendEmails).mockClear();
  });

  it("adds a slot, changes a capacity and removes a slot", async () => {
    expect(await saveFunkSoulJam("song-valerie", "sax", 1)).toMatchObject({
      ok: true,
    });
    expect(await slotsOf("song-valerie")).toContainEqual({
      categoryId: "sax",
      capacity: 1,
    });

    expect(await saveFunkSoulJam("song-valerie", "vocals", 3)).toMatchObject({
      ok: true,
    });
    expect(await slotsOf("song-valerie")).toContainEqual({
      categoryId: "vocals",
      capacity: 3,
    });

    expect(await saveFunkSoulJam("song-valerie", "drums", null)).toMatchObject({
      ok: true,
    });
    const slots = await slotsOf("song-valerie");
    expect(slots?.map((s) => s.categoryId)).not.toContain("drums");
  });

  it("refuses two slots of one category on a song", async () => {
    const before = await getEditableSession("funk-soul-jam");
    if (!before) {
      throw new Error("seed session missing");
    }
    const form = formOf(before);
    const [first, ...rest] = form.setlist;
    if (!first) {
      throw new Error("seed setlist empty");
    }
    const result = await updateSessionAction("funk-soul-jam", {
      ...form,
      setlist: [
        {
          ...first,
          slots: [...first.slots, { categoryId: "vocals", capacity: 1 }],
        },
        ...rest,
      ],
    });
    expect(result).toMatchObject({
      ok: false,
      error: "Check the highlighted fields",
    });
  });

  it("refuses a capacity below 1", async () => {
    expect(await saveFunkSoulJam("song-valerie", "vocals", 0)).toMatchObject({
      ok: false,
      error: "Check the highlighted fields",
    });
  });

  it("refuses a new slot for a removed instrument, saving nothing", async () => {
    const slotsBefore = await db.$count(slot);
    expect(await saveFunkSoulJam("song-valerie", "violin", 1)).toEqual({
      ok: false,
      error:
        "Violin was removed from the instruments, so it can't get a new slot",
    });
    expect(await db.$count(slot)).toBe(slotsBefore);
  });

  it("keeps an existing slot of an instrument removed since", async () => {
    await db
      .update(instrumentCategory)
      .set({ active: false })
      .where(eq(instrumentCategory.id, "keys"));

    expect(await saveFunkSoulJam("song-superstition", "keys", 2)).toMatchObject(
      { ok: true }
    );
    expect(await slotsOf("song-superstition")).toContainEqual({
      categoryId: "keys",
      capacity: 2,
    });
  });

  it("gives a new song only the slots the form lists", async () => {
    const before = await getEditableSession("funk-soul-jam");
    if (!before) {
      throw new Error("seed session missing");
    }
    const form = formOf(before);
    expect(
      await updateSessionAction("funk-soul-jam", {
        ...form,
        setlist: [...form.setlist, { ...TAKE_ON_ME, slots: [] }],
      })
    ).toMatchObject({ ok: true });
    expect(await slotsOf("song-take-on-me")).toEqual([]);
  });
});

describe("slot sign-outs after sign-ups opened (JAM-8)", () => {
  beforeEach(() => {
    vi.mocked(sendEmails).mockClear();
  });

  it("signs out the players over a lowered capacity and tells them", async () => {
    expect(await saveFunkSoulJam("song-september", "guitar", 1)).toMatchObject({
      ok: true,
    });

    expect(await queueOf("song-september", "guitar")).toEqual([
      "user-maximilian",
    ]);
    expect(sentEmails()).toEqual([
      expect.objectContaining({
        subject: "Setlist change for Funk & Soul Jam",
        text: expect.stringContaining(
          "Your place for Guitar in “September” at Funk & Soul Jam"
        ),
      }),
    ]);
  });

  it("keeps the substitutes queued when the capacity is lowered", async () => {
    await saveFunkSoulJam("song-superstition", "drums", 2);
    expect(await queueOf("song-superstition", "drums")).toEqual([
      "user-marek",
      "user-sofia",
      "user-tomas",
    ]);

    await saveFunkSoulJam("song-superstition", "drums", 1);
    expect(await queueOf("song-superstition", "drums")).toEqual([
      "user-marek",
      "user-tomas",
    ]);
  });

  it("signs nobody out when a capacity goes up", async () => {
    await saveFunkSoulJam("song-superstition", "drums", 3);

    expect(await queueOf("song-superstition", "drums")).toEqual([
      "user-marek",
      "user-sofia",
      "user-tomas",
    ]);
    expect(sentEmails()).toEqual([]);
  });

  it("signs out everyone in a removed slot and tells them", async () => {
    expect(
      await saveFunkSoulJam("song-superstition", "keys", null)
    ).toMatchObject({ ok: true });

    expect(await queueOf("song-superstition", "keys")).toEqual([]);
    expect(
      sentEmails()
        .map((email) => email.to)
        .toSorted()
    ).toEqual(["hana.s@mail.muni.cz", "lucie.p@mail.muni.cz"].toSorted());
  });

  it("signs out as many players as the editor warned about", async () => {
    const before = await getEditableSession("funk-soul-jam");
    if (!before) {
      throw new Error("seed session missing");
    }
    const lowered = withSlot(
      withSlot(formOf(before), "song-superstition", "drums", 1),
      "song-superstition",
      "keys",
      null
    );
    const count = await db.$count(performerSignup);

    await updateSessionAction("funk-soul-jam", lowered);

    expect(count - (await db.$count(performerSignup))).toBe(
      countSignOuts(before, lowered).players
    );
    expect(countSignOuts(before, lowered).players).toBeGreaterThan(0);
  });
});
