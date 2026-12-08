// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getSongAgenda } from "@/modules/songs/server";
import { getCurrentUser } from "@/modules/users/server";
import type * as UsersServer from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { jamSession } from "@/server/db/schema";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";

import {
  changeListener,
  changeSlotSignUp,
  getListenerPlaces,
  getEditableSession,
  getNextSession,
  getPastSessions,
  getSessionDetail,
  getSessionsInMonth,
  getSetlistSongSessions,
  getUpcomingSessions,
} from "./server";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});
vi.mock("@/modules/users/server", async (importOriginal) => ({
  ...(await importOriginal<typeof UsersServer>()),
  getCurrentUser: vi.fn(),
}));

const MEMBER: CurrentUser = { id: "mock", name: "Demo", role: "member" };
// Tomáš manages most seeded sessions, the drafts included; Hana manages others.
const MANAGER: CurrentUser = {
  id: "user-tomas",
  name: "Tomáš",
  role: "manager",
};
const HANA: CurrentUser = { id: "user-hana", name: "Hana", role: "manager" };
const ADMIN: CurrentUser = { id: "mock", name: "Demo", role: "admin" };
const ZUZANA: CurrentUser = {
  id: "user-zuzana",
  name: "Zuzana Nová",
  role: "member",
};

// Approved, with no place at the Funk & Soul Jam: Zuzana listens there.
const ROBERT: CurrentUser = {
  id: "user-robert",
  name: "Robert Kříž",
  role: "member",
};

const ids = (sessions: { id: string }[]) => sessions.map((s) => s.id);

// people — ids of the people in a slot list
const people = (persons: { id: string }[] = []) => persons.map((p) => p.id);

// slotOf — a slot of the Funk & Soul Jam as stored
const slotOf = async (itemId: string, instrument: string) => {
  const session = await getSessionDetail("funk-soul-jam", MANAGER);
  return session?.setlist
    .find((item) => item.id === itemId)
    ?.slots.find((slot) => slot.instrument === instrument);
};

beforeEach(async () => {
  await resetTestDb(db as Parameters<typeof resetTestDb>[0]);
  vi.mocked(getCurrentUser).mockResolvedValue(MANAGER);
});

// upcoming — ids of the next sessions the viewer sees
const upcoming = async (viewer: CurrentUser) =>
  ids(await getUpcomingSessions({ now: TEST_NOW, limit: 10, viewer }));

describe("getUpcomingSessions", () => {
  it("lists the next sessions without drafts or cancelled ones", async () => {
    const sessions = await getUpcomingSessions({
      now: TEST_NOW,
      limit: 3,
      viewer: MEMBER,
    });
    expect(sessions).toEqual([
      expect.objectContaining({
        id: "acoustic-warm-up",
        startsAt: "2026-12-09T16:00:00.000Z",
        venueShort: "A217",
      }),
      expect.objectContaining({ id: "funk-soul-jam" }),
      expect.objectContaining({ id: "late-night-blues" }),
    ]);
  });

  it("shows drafts to their manager and admins only (JAM-11)", async () => {
    expect(await upcoming(MANAGER)).toContain("movie-soundtracks");
    expect(await upcoming(ADMIN)).toContain("movie-soundtracks");
    expect(await upcoming(HANA)).not.toContain("movie-soundtracks");
  });
});

describe("getSessionsInMonth", () => {
  it("lists the month's sessions by start, cancelled ones included", async () => {
    expect(
      ids(await getSessionsInMonth({ year: 2026, month: 12 }, MEMBER))
    ).toEqual([
      "acoustic-warm-up",
      "funk-soul-jam",
      "punk-night",
      "late-night-blues",
    ]);
  });

  it("shows drafts to their manager and admins only (JAM-11)", async () => {
    const january = { year: 2027, month: 1 };
    expect(ids(await getSessionsInMonth(january, MEMBER))).not.toContain(
      "movie-soundtracks"
    );
    expect(ids(await getSessionsInMonth(january, HANA))).not.toContain(
      "movie-soundtracks"
    );
    expect(ids(await getSessionsInMonth(january, MANAGER))).toContain(
      "movie-soundtracks"
    );
    expect(ids(await getSessionsInMonth(january, ADMIN))).toContain(
      "movie-soundtracks"
    );
  });

  it("puts a session in the month of its Prague start", async () => {
    await db.insert(jamSession).values({
      id: "new-year-eve",
      title: "Midnight Jam",
      startsAt: new Date("2026-11-30T23:30:00Z"),
      venue: "FI MUNI, Room A217",
      venueShort: "A217",
      listenerCapacity: 40,
      status: "SIGNUPS_OPEN",
    });

    expect(
      ids(await getSessionsInMonth({ year: 2026, month: 12 }, MEMBER))
    ).toContain("new-year-eve");
    expect(
      ids(await getSessionsInMonth({ year: 2026, month: 11 }, MEMBER))
    ).not.toContain("new-year-eve");
  });
});

describe("getSessionDetail", () => {
  it("loads the setlist with its slots, players and queues", async () => {
    const session = await getSessionDetail("funk-soul-jam", MEMBER);

    expect(session?.setlist.map((item) => item.song.id)).toEqual([
      "song-superstition",
      "song-september",
      "song-get-lucky",
      "song-aint-no-sunshine",
      "song-valerie",
    ]);
    const [superstition] = session?.setlist ?? [];
    expect(superstition?.slots.map((slot) => slot.instrument)).toEqual([
      "Vocals",
      "Bass",
      "Drums",
      "Guitar",
      "Keys",
    ]);
    expect(superstition?.slots[2]).toMatchObject({
      players: [{ id: "user-marek" }],
      queue: [{ id: "user-sofia" }, { id: "user-tomas" }],
    });
  });

  it("marks the viewer", async () => {
    const session = await getSessionDetail("funk-soul-jam", MEMBER);
    const bass = session?.setlist[1]?.slots.find(
      (slot) => slot.instrument === "Bass"
    );
    expect(bass?.players).toEqual([
      expect.objectContaining({ id: "mock", isViewer: true }),
    ]);
  });

  it("hides drafts from members and other managers", async () => {
    expect(await getSessionDetail("movie-soundtracks", MEMBER)).toBeNull();
    expect(await getSessionDetail("movie-soundtracks", HANA)).toBeNull();
    expect(await getSessionDetail("movie-soundtracks", MANAGER)).toMatchObject({
      id: "movie-soundtracks",
      status: "DRAFT",
    });
  });

  it("returns null for an unknown session", async () => {
    expect(await getSessionDetail("no-such-jam", MANAGER)).toBeNull();
  });

  it("names the session's manager, for who may edit it (JAM-11)", async () => {
    expect(await getSessionDetail("movie-soundtracks", MANAGER)).toMatchObject({
      managerId: MANAGER.id,
    });
  });
});

describe("getNextSession", () => {
  it("highlights the next published session with its counts", async () => {
    expect(await getNextSession(TEST_NOW)).toEqual({
      id: "acoustic-warm-up",
      title: "Acoustic Warm-up",
      startsAt: "2026-12-09T16:00:00.000Z",
      venue: "FI MUNI, Room A217",
      venueShort: "A217",
      status: "SIGNUPS_OPEN",
      songCount: 2,
      freeSlotCount: 0,
      musicianCount: 5,
    });
  });

  it("skips a cancelled session", async () => {
    const beforePunkNight = new Date("2026-12-23T17:00:00Z");
    expect(await getNextSession(beforePunkNight)).toMatchObject({
      id: "late-night-blues",
    });
  });

  it("skips drafts", async () => {
    const afterTheLastPublished = new Date("2027-01-07T00:00:00Z");
    expect(await getNextSession(afterTheLastPublished)).toBeNull();
  });
});

describe("getPastSessions", () => {
  it("lists the latest finished sessions with their songs", async () => {
    const sessions = await getPastSessions(3);
    expect(sessions).toHaveLength(3);
    expect(sessions.every((s) => s.status === "FINISHED")).toBe(true);
    const starts = sessions.map((s) => s.startsAt);
    expect(starts).toEqual(starts.toSorted().toReversed());
    expect(sessions[0]?.setlist.length).toBeGreaterThan(0);
  });
});

describe("getSetlistSongSessions", () => {
  it("lists setlist songs with their session and performers, cancelled sessions left out", async () => {
    const rows = await getSetlistSongSessions();
    expect(rows).toContainEqual({
      songId: "song-superstition",
      sessionId: "funk-soul-jam",
      title: "Funk & Soul Jam",
      startsAt: "2026-12-09T18:00:00.000Z",
      status: "SIGNUPS_OPEN",
      performerIds: expect.arrayContaining([expect.any(String)]),
    });
    const superstition = rows.find((row) => row.songId === "song-superstition");
    expect(new Set(superstition?.performerIds).size).toBe(
      superstition?.performerIds.length
    );
    // A song nobody signed up for has an empty list.
    expect(
      rows.find((row) => row.sessionId === "britpop-night")?.performerIds
    ).toEqual([]);
    expect(rows.map((row) => row.sessionId)).not.toContain("halloween-covers");
  });
});

describe("getSongAgenda", () => {
  it("lists songs most-voted first", async () => {
    const agenda = await getSongAgenda();
    const votes = agenda.map((song) => song.votes);
    expect(votes).toEqual(votes.toSorted((a, b) => b - a));
    expect(votes[0]).toBeGreaterThan(0);
  });

  it("leaves out songs kept without a suggestion", async () => {
    const agenda = await getSongAgenda();
    expect(agenda.map((song) => song.id)).not.toContain(
      "song-somebodys-watching-me"
    );
  });
});

describe("getEditableSession", () => {
  it("loads a session for the editor in Prague time", async () => {
    expect(await getEditableSession("funk-soul-jam")).toMatchObject({
      id: "funk-soul-jam",
      state: "SIGNUPS_OPEN",
      startsAt: "2026-12-09T19:00",
      setlist: expect.arrayContaining([
        expect.objectContaining({
          id: "song-superstition",
          slots: expect.arrayContaining([
            expect.objectContaining({ categoryId: "vocals", capacity: 1 }),
            expect.objectContaining({ categoryId: "keys", capacity: 1 }),
          ]),
        }),
      ]),
    });
  });

  it("is for managers only", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(MEMBER);
    expect(await getEditableSession("funk-soul-jam")).toBeUndefined();
  });

  it("is only for the session's manager and admins (JAM-11)", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(HANA);
    expect(await getEditableSession("funk-soul-jam")).toBeUndefined();

    vi.mocked(getCurrentUser).mockResolvedValue(ADMIN);
    expect(await getEditableSession("funk-soul-jam")).toMatchObject({
      id: "funk-soul-jam",
    });
  });
});

describe("changeSlotSignUp", () => {
  it("signs the user up for a free place", async () => {
    const result = await changeSlotSignUp(
      {
        kind: "signUp",
        sessionId: "funk-soul-jam",
        itemId: "funk-soul-jam-2",
        instrument: "Vocals",
      },
      ROBERT
    );

    expect(result).toEqual({ ok: true });
    const vocals = await slotOf("funk-soul-jam-2", "Vocals");
    expect(people(vocals?.players)).toEqual(["user-klara", "user-robert"]);
  });

  it("gives the place of a player who signs out to the first substitute", async () => {
    const marek: CurrentUser = {
      id: "user-marek",
      name: "Marek",
      role: "member",
    };
    const result = await changeSlotSignUp(
      {
        kind: "signOut",
        sessionId: "funk-soul-jam",
        itemId: "funk-soul-jam-1",
        instrument: "Drums",
      },
      marek
    );

    expect(result).toEqual({ ok: true });
    const drums = await slotOf("funk-soul-jam-1", "Drums");
    expect(people(drums?.players)).toEqual(["user-sofia"]);
    expect(people(drums?.queue)).toEqual(["user-tomas"]);
  });

  it("puts the user at the end of a full slot's queue", async () => {
    const result = await changeSlotSignUp(
      {
        kind: "joinQueue",
        sessionId: "funk-soul-jam",
        itemId: "funk-soul-jam-1",
        instrument: "Keys",
      },
      ROBERT
    );

    expect(result).toEqual({ ok: true });
    const keys = await slotOf("funk-soul-jam-1", "Keys");
    expect(people(keys?.queue)).toEqual(["user-hana", "user-robert"]);
  });

  it("takes the user out of a queue", async () => {
    const result = await changeSlotSignUp(
      {
        kind: "leaveQueue",
        sessionId: "funk-soul-jam",
        itemId: "funk-soul-jam-3",
        instrument: "Guitar",
      },
      MEMBER
    );

    expect(result).toEqual({ ok: true });
    const guitar = await slotOf("funk-soul-jam-3", "Guitar");
    expect(people(guitar?.queue)).toEqual(["user-maximilian"]);
  });

  it("changes nothing when a rule refuses", async () => {
    const result = await changeSlotSignUp(
      {
        kind: "signUp",
        sessionId: "funk-soul-jam",
        itemId: "funk-soul-jam-1",
        instrument: "Drums",
      },
      ROBERT
    );

    expect(result).toEqual({ ok: false, reason: "full" });
    const drums = await slotOf("funk-soul-jam-1", "Drums");
    expect(people(drums?.players)).toEqual(["user-marek"]);
    expect(people(drums?.queue)).toEqual(["user-sofia", "user-tomas"]);
  });

  it("refuses sessions that don't take sign-ups", async () => {
    expect(
      await changeSlotSignUp(
        {
          kind: "signUp",
          sessionId: "welcome-jam",
          itemId: "welcome-jam-1",
          instrument: "Vocals",
        },
        ROBERT
      )
    ).toEqual({ ok: false, reason: "closed" });
  });

  it("doesn't find drafts for members", async () => {
    expect(
      await changeSlotSignUp(
        {
          kind: "signUp",
          sessionId: "movie-soundtracks",
          itemId: "movie-soundtracks-1",
          instrument: "Vocals",
        },
        ROBERT
      )
    ).toEqual({ ok: false, reason: "notFound" });
  });
});

// places — the listener places of a session as the user sees them
const places = (sessionId: string, capacity: number, user: CurrentUser) =>
  getListenerPlaces(sessionId, capacity, user.id);

describe("changeListener", () => {
  it("registers a member to listen", async () => {
    expect(
      await changeListener({ kind: "join", sessionId: "funk-soul-jam" }, ROBERT)
    ).toEqual({ ok: true });

    const result = await places("funk-soul-jam", 40, ROBERT);
    expect(result.viewer).toEqual({ status: "attending" });
    expect(result.attending).toBe(4);
  });

  it("puts a member on the waitlist when the room is full", async () => {
    await changeListener(
      { kind: "join", sessionId: "acoustic-warm-up" },
      ROBERT
    );

    const result = await places("acoustic-warm-up", 3, ROBERT);
    expect(result.viewer).toEqual({ status: "waitlisted", position: 3 });
    expect(result).toMatchObject({ attending: 3, waitlisted: 3 });
  });

  it("moves the first waiting up when a listener leaves (LIST-3)", async () => {
    const jakub: CurrentUser = {
      id: "user-jakub",
      name: "Jakub",
      role: "member",
    };
    expect(
      await changeListener(
        { kind: "leave", sessionId: "acoustic-warm-up" },
        jakub
      )
    ).toEqual({ ok: true });

    const viewer = await places("acoustic-warm-up", 3, MEMBER);
    expect(viewer.viewer).toEqual({ status: "attending" });
  });

  it("refuses a member who plays at the session (rule 6)", async () => {
    const klara: CurrentUser = {
      id: "user-klara",
      name: "Klára",
      role: "member",
    };
    expect(
      await changeListener({ kind: "join", sessionId: "funk-soul-jam" }, klara)
    ).toEqual({ ok: false, reason: "performer" });
  });

  it("refuses a slot sign-up of a listener (rule 6)", async () => {
    expect(
      await changeSlotSignUp(
        {
          kind: "signUp",
          sessionId: "funk-soul-jam",
          itemId: "funk-soul-jam-2",
          instrument: "Vocals",
        },
        ZUZANA
      )
    ).toEqual({ ok: false, reason: "listener" });
  });

  it("refuses twice and leaving without a place", async () => {
    expect(
      await changeListener({ kind: "join", sessionId: "funk-soul-jam" }, ZUZANA)
    ).toEqual({ ok: false, reason: "alreadyIn" });
    expect(
      await changeListener(
        { kind: "leave", sessionId: "funk-soul-jam" },
        ROBERT
      )
    ).toEqual({ ok: false, reason: "notRegistered" });
  });

  it("refuses sessions that don't take sign-ups", async () => {
    expect(
      await changeListener(
        { kind: "join", sessionId: "late-night-blues" },
        ROBERT
      )
    ).toEqual({ ok: false, reason: "closed" });
  });
});
