import { afterEach, describe, expect, it, vi } from "vitest";

import type { CurrentUser } from "@/modules/users/types";

import { MOCK_SONGS } from "./mock";
import type { SuggestSongInput } from "./schemas";
import { addSuggestion, getCatalogueDeezerIds, getSongGenres } from "./server";

// server-only throws outside a React server environment, e.g. in tests.
vi.mock("server-only", () => ({}));

const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };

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

// addSuggestion changes the in-memory catalogue: put it back after each test.
const originalSongs = [...MOCK_SONGS];
afterEach(() => {
  MOCK_SONGS.splice(0, MOCK_SONGS.length, ...originalSongs);
});

describe("addSuggestion", () => {
  it("adds a Deezer track with the data copied from Deezer (NFR-2)", async () => {
    const result = await addSuggestion(
      { source: "deezer", deezerId: 3_100_003 },
      MEMBER
    );

    expect(result).toMatchObject({
      ok: true,
      song: {
        title: "Uptown Funk",
        artist: "Mark Ronson, Bruno Mars",
        album: "Uptown Special",
        genre: "Funk",
        deezerId: 3_100_003,
        link: null,
      },
    });
    expect(MOCK_SONGS.at(-1)?.title).toBe("Uptown Funk");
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

  it("gives a new song an id no other song has", async () => {
    const taken = new Set(MOCK_SONGS.map(({ id }) => id));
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
      song: { link: "https://example.com/jam", genre: "Funk", deezerId: null },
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

  it("refuses a Deezer track that isn't there", async () => {
    expect(
      await addSuggestion({ source: "deezer", deezerId: 1 }, MEMBER)
    ).toEqual({ ok: false, reason: "notFound" });
  });

  it("points to the existing song instead of adding a duplicate (SONG-3)", async () => {
    const count = MOCK_SONGS.length;

    // Same Deezer track as "Get Lucky" in the catalogue.
    expect(
      await addSuggestion({ source: "deezer", deezerId: 3_000_115 }, MEMBER)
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

    expect(MOCK_SONGS).toHaveLength(count);
  });

  it("tells which tab the existing song is on", async () => {
    // "Dreams" is a suggestion, "Valerie" was played at a finished session.
    expect(
      await addSuggestion(
        manual({ title: "Dreams", artist: "Fleetwood Mac" }),
        MEMBER
      )
    ).toMatchObject({ reason: "duplicate", tab: "suggestions" });
    expect(
      await addSuggestion(
        manual({ title: "Valerie", artist: "Amy Winehouse" }),
        MEMBER
      )
    ).toMatchObject({ reason: "duplicate", tab: "played" });
  });
});

describe("getCatalogueDeezerIds", () => {
  it("lists the Deezer ids of the catalogue, without manual songs", async () => {
    const ids = await getCatalogueDeezerIds();
    expect(ids).toContain(3_000_115);
    expect(ids).toHaveLength(
      MOCK_SONGS.filter(({ deezerId }) => deezerId !== null).length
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
