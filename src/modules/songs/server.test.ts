// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { eq, isNotNull } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import {
  setlistItem,
  song,
  songSuggestion,
  songVote,
} from "@/server/db/schema";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";

import { fakeCatalog } from "./catalog/fake";
import { CatalogUnavailableError } from "./catalog/types";
import type { SuggestSongInput } from "./schemas";
import {
  addSuggestion,
  getAgendaTab,
  getCatalogueTrackStates,
  getSongGenres,
  getSuggestion,
  removeSuggestion,
  suggestAgain,
  toggleSongVote,
} from "./server";

// server-only throws outside a React server environment, e.g. in tests.
vi.mock("server-only", () => ({}));
vi.mock("@/server/email", () => ({ sendEmails: vi.fn() }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };
const EVA: CurrentUser = { id: "user-eva", name: "Eva", role: "member" };
const MANAGER: CurrentUser = {
  id: "user-tomas",
  name: "Tomáš",
  role: "manager",
};

const manual = (
  overrides: Partial<Extract<SuggestSongInput, { source: "manual" }>> = {}
): SuggestSongInput => ({
  source: "manual",
  title: "Our Own Jam",
  artist: "FI-g House Band",
  link: "",
  genre: "",
  ...overrides,
});

// Every test starts from the seed data.
beforeEach(async () => {
  await resetTestDb(db);
});
afterEach(() => {
  vi.restoreAllMocks();
});

// catalogDown — the music catalog fails once, as when Deezer is down; the
// error log it causes is silenced
const catalogDown = (method: "search" | "getTrack") => {
  vi.spyOn(console, "error").mockImplementation(() => {
    // silenced
  });
  vi.spyOn(fakeCatalog, method).mockRejectedValueOnce(
    new CatalogUnavailableError("Deezer can't be reached")
  );
};

const songsTitled = (title: string) =>
  db.select().from(song).where(eq(song.title, title));

describe("addSuggestion", () => {
  it("adds a catalog track with the data copied from the catalog (NFR-2)", async () => {
    const result = await addSuggestion(
      { source: "catalog", externalId: "92734438" },
      MEMBER,
      TEST_NOW
    );

    expect(result).toMatchObject({
      ok: true,
      song: {
        title: "Uptown Funk",
        artist: "Mark Ronson, Bruno Mars",
        album: "Uptown Special",
        genre: "Funk",
        externalSource: "deezer",
        externalId: "92734438",
        link: null,
      },
    });
    expect(await songsTitled("Uptown Funk")).toHaveLength(1);
  });

  it("starts the suggestion with the author's upvote (SONG-1)", async () => {
    const result = await addSuggestion(manual(), MEMBER, TEST_NOW);

    expect(result).toMatchObject({
      ok: true,
      song: {
        suggestedBy: { id: "user-lucie", name: "Lucie", surname: "Pokorná" },
        voterIds: ["user-lucie"],
      },
    });
  });

  it("reuses a song the club kept without a suggestion, instead of copying it", async () => {
    // "Somebody's Watching Me" is only the club's copy: its suggestion was deleted.
    const result = await addSuggestion(
      manual({ title: "somebody's watching me", artist: "ROCKWELL" }),
      MEMBER,
      TEST_NOW
    );

    expect(result).toMatchObject({
      ok: true,
      song: {
        id: "song-somebodys-watching-me",
        suggestedBy: { id: "user-lucie" },
        voterIds: ["user-lucie"],
      },
    });
    expect(await db.$count(song, eq(song.artist, "Rockwell"))).toBe(1);
    expect(await votesOf("song-somebodys-watching-me")).toEqual([
      { userId: "user-lucie" },
    ]);
  });

  it("gives a new song an id no other song has", async () => {
    const existing = await db.select({ id: song.id }).from(song);
    const taken = new Set(existing.map(({ id }) => id));
    const result = await addSuggestion(manual(), MEMBER, TEST_NOW);
    expect(result.ok).toBe(true);
    expect(result.ok && taken.has(result.song.id)).toBe(false);
  });

  it("keeps the link and genre of a manual song, empty ones as null (SONG-2)", async () => {
    const withDetails = await addSuggestion(
      manual({ link: "https://example.com/jam", genre: "Funk" }),
      MEMBER,
      TEST_NOW
    );
    expect(withDetails).toMatchObject({
      ok: true,
      song: {
        link: "https://example.com/jam",
        genre: "Funk",
        externalSource: null,
        externalId: null,
      },
    });

    const without = await addSuggestion(
      manual({ title: "Another Jam" }),
      MEMBER,
      TEST_NOW
    );
    expect(without).toMatchObject({
      ok: true,
      song: { link: null, genre: null },
    });
  });

  it("refuses a catalog track that isn't there", async () => {
    expect(
      await addSuggestion(
        { source: "catalog", externalId: "1" },
        MEMBER,
        TEST_NOW
      )
    ).toEqual({ ok: false, reason: "notFound" });
  });

  it("adds nothing when the music catalog can't be asked", async () => {
    const before = await db.$count(song);
    catalogDown("getTrack");

    expect(
      await addSuggestion(
        { source: "catalog", externalId: "92734438" },
        MEMBER,
        TEST_NOW
      )
    ).toEqual({ ok: false, reason: "unavailable" });
    expect(await db.$count(song)).toBe(before);
  });

  it("points to the existing song instead of adding a duplicate (SONG-3)", async () => {
    const before = await db.$count(song);
    // Same catalog track as "Get Lucky" in the catalogue.
    expect(
      await addSuggestion(
        { source: "catalog", externalId: "67238735" },
        MEMBER,
        TEST_NOW
      )
    ).toMatchObject({
      ok: false,
      reason: "duplicate",
      existing: { title: "Get Lucky" },
    });
    // Same title and artist, typed differently.
    expect(
      await addSuggestion(
        manual({ title: "get lucky", artist: "DAFT PUNK" }),
        MEMBER,
        TEST_NOW
      )
    ).toMatchObject({ ok: false, reason: "duplicate" });

    expect(await db.$count(song)).toBe(before);
  });

  it("tells which tab the existing song is on", async () => {
    // "Dreams" is a suggestion, "Superstition" on an upcoming setlist.
    expect(
      await addSuggestion(
        manual({ title: "Dreams", artist: "Fleetwood Mac" }),
        MEMBER,
        TEST_NOW
      )
    ).toMatchObject({ reason: "duplicate", tab: "suggestions" });
    expect(
      await addSuggestion(
        manual({ title: "Superstition", artist: "Stevie Wonder" }),
        MEMBER,
        TEST_NOW
      )
    ).toMatchObject({ reason: "duplicate", tab: "on-setlist" });
  });

  it("suggests a played song again, reusing it, with only the new author's vote", async () => {
    // "Hey Jude" was played at the Welcome Jam; its old suggestion is gone.
    const before = await db.$count(song);
    const result = await addSuggestion(
      { source: "catalog", externalId: "2947340" },
      EVA,
      TEST_NOW
    );

    expect(result).toMatchObject({
      ok: true,
      song: { id: "song-mr-brightside", suggestedBy: { id: "user-eva" } },
    });
    expect(await db.$count(song)).toBe(before);
    expect(await votesOf("song-mr-brightside")).toEqual([
      { userId: "user-eva" },
    ]);
    // In Suggestions again, and still in Played.
    const filters = { q: "", genre: null, artist: null };
    const [suggestions, played] = await Promise.all([
      getAgendaTab(
        { ...filters, tab: "suggestions", sort: "votes", dir: "desc" },
        EVA,
        TEST_NOW
      ),
      getAgendaTab(
        { ...filters, tab: "played", sort: "date", dir: "desc" },
        EVA,
        TEST_NOW
      ),
    ]);
    expect(suggestions.rows.map((row) => row.id)).toContain(
      "song-mr-brightside"
    );
    expect(played.rows.map((row) => row.id)).toContain("song-mr-brightside");
  });

  it("adds one suggestion when someone else suggests the song at the same moment", async () => {
    // Eva's suggestion lands after the duplicate check, before the save: the
    // unique song id of a suggestion still refuses the second one (NFR-3).
    const transaction = db.transaction.bind(db);
    vi.spyOn(db, "transaction").mockImplementationOnce(async (run) => {
      await db.insert(songSuggestion).values({
        songId: "song-somebodys-watching-me",
        suggestedBy: "user-eva",
      });
      return transaction(run);
    });

    expect(
      await addSuggestion(
        manual({ title: "Somebody's Watching Me", artist: "Rockwell" }),
        MEMBER,
        TEST_NOW
      )
    ).toMatchObject({
      ok: false,
      reason: "duplicate",
      existing: { id: "song-somebodys-watching-me" },
      tab: "suggestions",
    });
    expect(
      await db.$count(
        songSuggestion,
        eq(songSuggestion.songId, "song-somebodys-watching-me")
      )
    ).toBe(1);
    expect(await votesOf("song-somebodys-watching-me")).toEqual([]);
  });
});

describe("suggestAgain", () => {
  it("suggests a played song again with the author's vote (SONG-7)", async () => {
    // "Hey Jude" was played at the Welcome Jam.
    expect(await suggestAgain("song-hey-jude", EVA, TEST_NOW)).toMatchObject({
      ok: true,
      song: { id: "song-hey-jude", suggestedBy: { id: "user-eva" } },
    });
    expect(await votesOf("song-hey-jude")).toEqual([{ userId: "user-eva" }]);
  });

  it("refuses a song in Suggestions or On setlist", async () => {
    expect(await suggestAgain("song-dreams", EVA, TEST_NOW)).toMatchObject({
      ok: false,
      reason: "duplicate",
      tab: "suggestions",
    });
    // "Valerie" was played, and is on the next setlist again.
    expect(await suggestAgain("song-valerie", EVA, TEST_NOW)).toMatchObject({
      ok: false,
      reason: "duplicate",
      tab: "on-setlist",
    });
  });

  it("refuses a song the club doesn't have", async () => {
    expect(await suggestAgain("no-such-song", EVA, TEST_NOW)).toEqual({
      ok: false,
      reason: "notFound",
    });
  });
});

describe("getCatalogueTrackStates", () => {
  it("tells where the agenda has each catalog track, without manual or kept-only songs", async () => {
    const states = await getCatalogueTrackStates(TEST_NOW);
    // "Dreams" is suggested, "Get Lucky" on an upcoming setlist.
    expect(states["63480987"]).toEqual({ tab: "suggestions" });
    expect(states["67238735"]).toEqual({ tab: "on-setlist" });
    expect(states["2947340"]).toMatchObject({
      tab: "played",
      lastPlayed: { id: "indie-classics" },
    });
    // "Somebody's Watching Me" is kept only as the club's copy.
    expect(states).not.toHaveProperty("1484703292");
    expect(Object.keys(states)).toHaveLength(
      (await db.$count(song, isNotNull(song.externalId))) - 1
    );
  });
});

describe("getSongGenres", () => {
  it("lists each genre once, sorted", async () => {
    const genres = await getSongGenres();
    expect(genres).toContain("Funk");
    expect(genres).toEqual([...new Set(genres)].toSorted());
  });
});

// votesOf — the song's upvotes, through its suggestion
const votesOf = (songId: string) =>
  db
    .select({ userId: songVote.userId })
    .from(songVote)
    .innerJoin(songSuggestion, eq(songSuggestion.id, songVote.suggestionId))
    .where(eq(songSuggestion.songId, songId));

const hasVoted = async (songId: string, userId: string) => {
  const votes = await votesOf(songId);
  return votes.some((vote) => vote.userId === userId);
};

describe("toggleSongVote", () => {
  it("adds a vote, and takes it back on the second call (SONG-4)", async () => {
    // "Espresso" has only its author's (Sofia's) vote.
    expect(await hasVoted("song-espresso", "user-lucie")).toBe(false);
    await toggleSongVote("song-espresso", "user-lucie");
    expect(await hasVoted("song-espresso", "user-lucie")).toBe(true);
    await toggleSongVote("song-espresso", "user-lucie");
    expect(await hasVoted("song-espresso", "user-lucie")).toBe(false);
  });
});

describe("toggleSongVote on a song without a suggestion", () => {
  it("votes nothing and creates no suggestion", async () => {
    // A manager put "Get Lucky" straight on a setlist: it was never suggested.
    await toggleSongVote("song-get-lucky", "user-lucie");

    expect(
      await db.$count(
        songSuggestion,
        eq(songSuggestion.songId, "song-get-lucky")
      )
    ).toBe(0);
    expect(await votesOf("song-get-lucky")).toEqual([]);
  });
});

describe("removeSuggestion", () => {
  it("deletes the suggestion with its votes and keeps the song", async () => {
    // "Dreams" has four votes.
    await removeSuggestion("song-dreams");
    expect(await db.$count(song, eq(song.id, "song-dreams"))).toBe(1);
    expect(
      await db.$count(songSuggestion, eq(songSuggestion.songId, "song-dreams"))
    ).toBe(0);
    expect(await votesOf("song-dreams")).toEqual([]);
  });

  it("leaves a draft's setlist as it is", async () => {
    // "Eye of the Tiger" is on the draft Movie Soundtracks.
    const before = await db.$count(
      setlistItem,
      eq(setlistItem.songId, "song-eye-of-the-tiger")
    );

    await removeSuggestion("song-eye-of-the-tiger");

    expect(
      await db.$count(
        setlistItem,
        eq(setlistItem.songId, "song-eye-of-the-tiger")
      )
    ).toBe(before);
    expect(before).toBeGreaterThan(0);
  });
});

// The edge cases the seed promises for the agenda, seen through the real queries.
describe("getSuggestion and getAgendaTab on the seed data", () => {
  it("has own suggestions that can and can't be deleted (SONG-1)", async () => {
    expect(
      await getSuggestion("song-take-on-me", MEMBER, TEST_NOW)
    ).toMatchObject({
      own: true,
      votes: 1,
      removable: true,
    });
    expect(await getSuggestion("song-creep", MEMBER, TEST_NOW)).toMatchObject({
      own: true,
      removable: false,
      removeBlock: "voted",
    });
  });

  it("has songs whose author took back their own vote", async () => {
    expect(
      await getSuggestion("song-feeling-good", EVA, TEST_NOW)
    ).toMatchObject({
      votes: 0,
      voted: false,
      removable: true,
    });
    expect(
      await getSuggestion("song-mr-blue-sky", EVA, TEST_NOW)
    ).toMatchObject({
      votes: 1,
      voted: false,
      removable: false,
    });
  });

  it("has songs without an author", async () => {
    expect(
      await getSuggestion("song-rolling-in-the-deep", MEMBER, TEST_NOW)
    ).toMatchObject({ suggestedBy: null, votes: 6, voted: true });
  });

  it("keeps a suggestion on a draft's setlist, deletable as usual", async () => {
    // Drafts don't remove suggestions: only publishing does.
    expect(
      await getSuggestion("song-eye-of-the-tiger", MANAGER, TEST_NOW)
    ).toMatchObject({ removable: true });
  });

  it("keeps a song whose only session was cancelled a plain suggestion", async () => {
    // "Thriller" was on the cancelled Halloween Covers.
    const filters = { q: "", genre: null, artist: null };
    const [suggestion, onSetlist, played] = await Promise.all([
      getSuggestion("song-thriller", MEMBER, TEST_NOW),
      getAgendaTab(
        { ...filters, tab: "on-setlist", sort: "date", dir: "asc" },
        MEMBER,
        TEST_NOW
      ),
      getAgendaTab(
        { ...filters, tab: "played", sort: "date", dir: "desc" },
        MEMBER,
        TEST_NOW
      ),
    ]);
    expect(suggestion).not.toBeNull();
    expect(onSetlist.rows.map((row) => row.id)).not.toContain("song-thriller");
    expect(played.rows.map((row) => row.id)).not.toContain("song-thriller");
  });

  it("lists songs on published upcoming setlists, without drafts (SONG-6)", async () => {
    const onSetlist = await getAgendaTab(
      {
        tab: "on-setlist",
        sort: "date",
        dir: "asc",
        q: "",
        genre: null,
        artist: null,
      },
      MEMBER,
      TEST_NOW
    );
    expect(onSetlist.tab).toBe("on-setlist");
    const byId = new Map(onSetlist.rows.map((row) => [row.id, row]));

    // "Get Lucky" was never suggested; "Valerie" was played before.
    for (const id of ["song-superstition", "song-get-lucky", "song-valerie"]) {
      expect(byId.get(id), id).toBeDefined();
    }
    expect(byId.get("song-superstition")).toMatchObject({
      sessions: [{ id: "funk-soul-jam" }],
    });
    // Only on the draft Movie Soundtracks.
    expect(byId.has("song-eye-of-the-tiger")).toBe(false);
    // Published songs have no suggestion, so they can't be voted on.
    expect(
      await getSuggestion("song-superstition", MEMBER, TEST_NOW)
    ).toBeNull();
  });

  it("counts a session as played once its start passes, even if not finished", async () => {
    // A month on, the upcoming Funk & Soul Jam has taken place without
    // anyone marking it finished.
    const later = new Date(TEST_NOW.getTime() + 30 * 24 * 60 * 60 * 1000);
    const played = await getAgendaTab(
      {
        tab: "played",
        sort: "date",
        dir: "desc",
        q: "",
        genre: null,
        artist: null,
      },
      MEMBER,
      later
    );
    expect(
      played.rows.find((row) => row.id === "song-superstition")
    ).toMatchObject({ lastPlayed: { id: "funk-soul-jam" }, timesPlayed: 1 });
    // The draft Movie Soundtracks played nothing, whatever its date.
    expect(played.rows.map((row) => row.id)).not.toContain(
      "song-eye-of-the-tiger"
    );
  });

  it("lists played songs with how often they were played (SONG-7)", async () => {
    const played = await getAgendaTab(
      {
        tab: "played",
        sort: "date",
        dir: "desc",
        q: "",
        genre: null,
        artist: null,
      },
      MEMBER,
      TEST_NOW
    );
    const titles = played.rows.map((row) => `${row.title} – ${row.artist}`);

    expect(titles).toContain("Hey Jude – The Beatles");
    expect(titles).toContain("Hallelujah – Jeff Buckley");
    expect(titles).not.toContain("Hallelujah – Leonard Cohen");
    // Played twice and on the next setlist again: in both tabs.
    expect(titles).toContain("Valerie – Amy Winehouse");
    expect(titles).not.toContain("Thriller – Michael Jackson");
    expect(played.rows[0]).toMatchObject({
      lastPlayed: { id: "grunge-revival" },
    });
  });
});
