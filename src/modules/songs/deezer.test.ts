import { describe, expect, it } from "vitest";

import { SEED_SONGS } from "@/server/db/seed";

import { getDeezerTrack, searchDeezer } from "./deezer";
import { MOCK_DEEZER_CATALOG } from "./deezer-mock";

const titles = (query: string) =>
  searchDeezer(query).map(({ title, artist }) => `${title} – ${artist}`);

describe("searchDeezer", () => {
  it("finds tracks by title or artist, ignoring case and spaces", () => {
    expect(titles("  GET lucky ")).toEqual(["Get Lucky – Daft Punk"]);
    expect(titles("jeff beck")).toEqual(["Superstition – Jeff Beck"]);
  });

  it("returns nothing for an empty query", () => {
    expect(searchDeezer("   ")).toEqual([]);
  });
});

describe("getDeezerTrack", () => {
  it("looks a track up by its Deezer id", () => {
    expect(getDeezerTrack(3_000_115)).toMatchObject({ title: "Get Lucky" });
    expect(getDeezerTrack(1)).toBeUndefined();
  });
});

// sameSong — the catalogue song with the same title and artist
const sameSong = (a: { title: string; artist: string }) =>
  SEED_SONGS.find(
    ({ title, artist }) => title === a.title && artist === a.artist
  );

describe("fake Deezer catalogue", () => {
  it("matches the seeded catalogue for songs already in it", () => {
    for (const track of MOCK_DEEZER_CATALOG) {
      const song = SEED_SONGS.find(
        ({ externalId }) => externalId === String(track.deezerId)
      );
      if (song) {
        expect(song).toMatchObject({
          title: track.title,
          artist: track.artist,
        });
      }
    }
  });

  it("uses the seeded song's Deezer id for a song already in it", () => {
    for (const track of MOCK_DEEZER_CATALOG) {
      const song = sameSong(track);
      if (song) {
        expect(song.externalId, `${track.title} – ${track.artist}`).toBe(
          String(track.deezerId)
        );
      }
    }
  });
});
