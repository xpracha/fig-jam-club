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
import { resetTestDb } from "@/server/db/test-db";
import { sendEmails } from "@/server/email";

import { fakeCatalog } from "./catalog/fake";
import { CatalogUnavailableError } from "./catalog/types";
import type { SuggestSongInput } from "./schemas";
import {
  addSuggestion,
  getAgendaTab,
  getCatalogueTrackIds,
  getSongGenres,
  getSuggestion,
  removeSong,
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
      MEMBER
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
    const result = await addSuggestion(manual(), MEMBER);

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
      MEMBER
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
    const result = await addSuggestion(manual(), MEMBER);
    expect(result.ok).toBe(true);
    expect(result.ok && taken.has(result.song.id)).toBe(false);
  });

  it("keeps the link and genre of a manual song, empty ones as null (SONG-2)", async () => {
    const withDetails = await addSuggestion(
      manual({ link: "https://example.com/jam", genre: "Funk" }),
      MEMBER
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
      MEMBER
    );
    expect(without).toMatchObject({
      ok: true,
      song: { link: null, genre: null },
    });
  });

  it("refuses a catalog track that isn't there", async () => {
    expect(
      await addSuggestion({ source: "catalog", externalId: "1" }, MEMBER)
    ).toEqual({ ok: false, reason: "notFound" });
  });

  it("adds nothing when the music catalog can't be asked", async () => {
    const before = await db.$count(song);
    catalogDown("getTrack");

    expect(
      await addSuggestion({ source: "catalog", externalId: "92734438" }, MEMBER)
    ).toEqual({ ok: false, reason: "unavailable" });
    expect(await db.$count(song)).toBe(before);
  });

  it("points to the existing song instead of adding a duplicate (SONG-3)", async () => {
    const before = await db.$count(song);
    // Same catalog track as "Get Lucky" in the catalogue.
    expect(
      await addSuggestion({ source: "catalog", externalId: "67238735" }, MEMBER)
    ).toMatchObject({
      ok: false,
      reason: "duplicate",
      existing: { title: "Get Lucky" },
    });
    // Same title and artist, typed differently.
    expect(
      await addSuggestion(
        manual({ title: "get lucky", artist: "DAFT PUNK" }),
        MEMBER
      )
    ).toMatchObject({ ok: false, reason: "duplicate" });

    expect(await db.$count(song)).toBe(before);
  });

  it("tells which tab the existing song is on", async () => {
    // "Dreams" is a suggestion, "Hey Jude" was played at a finished session.
    expect(
      await addSuggestion(
        manual({ title: "Dreams", artist: "Fleetwood Mac" }),
        MEMBER
      )
    ).toMatchObject({ reason: "duplicate", tab: "suggestions" });
    expect(
      await addSuggestion(
        manual({ title: "Hey Jude", artist: "The Beatles" }),
        MEMBER
      )
    ).toMatchObject({ reason: "duplicate", tab: "played" });
  });
});

describe("getCatalogueTrackIds", () => {
  it("lists the catalog track ids of the agenda, without manual or kept-only songs", async () => {
    const ids = await getCatalogueTrackIds();
    expect(ids).toContain("67238735");
    // "Somebody's Watching Me" is kept only as the club's copy: it can be suggested again.
    expect(ids).not.toContain("1484703292");
    expect(ids).toHaveLength(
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

// suggestionOf — the suggestion of "Get Lucky", put straight on a setlist
const suggestionOf = () =>
  db
    .select({ suggestedBy: songSuggestion.suggestedBy })
    .from(songSuggestion)
    .where(eq(songSuggestion.songId, "song-get-lucky"));

describe("toggleSongVote on a setlist pick", () => {
  it("gives the song a suggestion without an author on its first vote", async () => {
    // No suggestion yet.
    expect(await suggestionOf()).toEqual([]);

    await toggleSongVote("song-get-lucky", "user-lucie");
    expect(await suggestionOf()).toEqual([{ suggestedBy: null }]);
    expect(await hasVoted("song-get-lucky", "user-lucie")).toBe(true);

    // Taking the vote back keeps the suggestion.
    await toggleSongVote("song-get-lucky", "user-lucie");
    expect(await hasVoted("song-get-lucky", "user-lucie")).toBe(false);
    expect(await suggestionOf()).toHaveLength(1);
  });
});

describe("removeSong", () => {
  it("refuses a song played at a finished session, keeping its setlists", async () => {
    // "Valerie" was played and is on an upcoming setlist again.
    const before = await db.$count(
      setlistItem,
      eq(setlistItem.songId, "song-valerie")
    );
    await expect(removeSong("song-valerie")).rejects.toThrow(
      "played at a finished session"
    );
    expect(await db.$count(song, eq(song.id, "song-valerie"))).toBe(1);
    expect(
      await db.$count(setlistItem, eq(setlistItem.songId, "song-valerie"))
    ).toBe(before);
  });

  it("takes a song off upcoming setlists and emails its performers (admin cascade)", async () => {
    vi.mocked(sendEmails).mockClear();
    // Superstition is on the upcoming Funk & Soul Jam, with performers.
    await removeSong("song-superstition");

    expect(
      await db.$count(setlistItem, eq(setlistItem.songId, "song-superstition"))
    ).toBe(0);
    const [emails] = vi.mocked(sendEmails).mock.calls.at(-1) ?? [[]];
    expect(emails.length).toBeGreaterThan(0);
    expect(emails[0]).toMatchObject({
      subject: "Setlist change for Funk & Soul Jam",
      text: expect.stringContaining("“Superstition” was taken off the setlist"),
    });
  });

  it("deletes the suggestion with its votes and keeps the song", async () => {
    // "Dreams" has four votes.
    await removeSong("song-dreams");
    expect(await db.$count(song, eq(song.id, "song-dreams"))).toBe(1);
    expect(
      await db.$count(songSuggestion, eq(songSuggestion.songId, "song-dreams"))
    ).toBe(0);
    expect(await votesOf("song-dreams")).toEqual([]);
  });
});

// The edge cases the seed promises for the agenda, seen through the real queries.
describe("getSuggestion and getAgendaTab on the seed data", () => {
  it("has own suggestions that can and can't be deleted (SONG-1)", async () => {
    expect(await getSuggestion("song-take-on-me", MEMBER)).toMatchObject({
      own: true,
      votes: 1,
      removable: true,
    });
    expect(await getSuggestion("song-creep", MEMBER)).toMatchObject({
      own: true,
      removable: false,
      removeBlock: "voted",
    });
  });

  it("has songs whose author took back their own vote", async () => {
    expect(await getSuggestion("song-feeling-good", EVA)).toMatchObject({
      votes: 0,
      voted: false,
      removable: true,
    });
    expect(await getSuggestion("song-mr-blue-sky", EVA)).toMatchObject({
      votes: 1,
      voted: false,
      removable: false,
    });
  });

  it("has songs without an author", async () => {
    expect(
      await getSuggestion("song-rolling-in-the-deep", MEMBER)
    ).toMatchObject({ suggestedBy: null, votes: 6, voted: true });
  });

  it("links a draft setlist only for managers, but blocks deleting for all", async () => {
    expect(await getSuggestion("song-eye-of-the-tiger", MEMBER)).toMatchObject({
      onSetlist: null,
      removeBlock: "onSetlist",
      removable: false,
    });
    expect(await getSuggestion("song-eye-of-the-tiger", MANAGER)).toMatchObject(
      {
        onSetlist: { id: "movie-soundtracks" },
        removable: false,
      }
    );
  });

  it("ignores cancelled setlists and keeps played songs that come back", async () => {
    expect(await getSuggestion("song-thriller", MEMBER)).toMatchObject({
      onSetlist: null,
    });
    expect(await getSuggestion("song-valerie", MEMBER)).toMatchObject({
      onSetlist: { id: "funk-soul-jam" },
    });
  });

  it("lists played songs with how often they were played (SONG-7)", async () => {
    const played = await getAgendaTab(
      { tab: "played", sort: "recent", q: "", genre: null, artist: null },
      MEMBER
    );
    const titles = played.rows.map((row) => `${row.title} – ${row.artist}`);

    expect(titles).toContain("Hey Jude – The Beatles");
    expect(titles).toContain("Hallelujah – Jeff Buckley");
    expect(titles).not.toContain("Hallelujah – Leonard Cohen");
    expect(titles).not.toContain("Valerie – Amy Winehouse");
    expect(titles).not.toContain("Thriller – Michael Jackson");
    expect(played.rows[0]).toMatchObject({
      lastPlayed: { id: "grunge-revival" },
    });
  });
});
