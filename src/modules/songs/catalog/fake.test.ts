import { describe, expect, it } from "vitest";

import { SEED_SONGS } from "@/server/db/seed";

import { FAKE_CATALOG_TRACKS, fakeCatalog } from "./fake";

const titles = async (query: string) => {
  const tracks = await fakeCatalog.search(query);
  return tracks.map(({ title, artist }) => `${title} – ${artist}`);
};

describe("fakeCatalog.search", () => {
  it("finds tracks by title or artist, ignoring case and spaces", async () => {
    expect(await titles("  GET lucky ")).toEqual(["Get Lucky – Daft Punk"]);
    expect(await titles("jeff beck")).toEqual(["Superstition – Jeff Beck"]);
  });

  it("returns nothing for an empty query", async () => {
    expect(await fakeCatalog.search("   ")).toEqual([]);
  });
});

describe("fakeCatalog.getTrack", () => {
  it("looks a track up by its id", async () => {
    expect(await fakeCatalog.getTrack("67238735")).toMatchObject({
      title: "Get Lucky",
    });
    expect(await fakeCatalog.getTrack("1")).toBeNull();
  });
});

// sameSong — the seeded song with the same title and artist
const sameSong = (a: { title: string; artist: string }) =>
  SEED_SONGS.find(
    ({ title, artist }) => title === a.title && artist === a.artist
  );

describe("fake catalog and seed data", () => {
  it("match for songs already in the seeded catalogue", () => {
    for (const track of FAKE_CATALOG_TRACKS) {
      const song = SEED_SONGS.find(
        ({ externalId }) => externalId === track.externalId
      );
      if (song) {
        expect(song).toMatchObject({
          title: track.title,
          artist: track.artist,
        });
      }
    }
  });

  it("use the seeded song's id for a song already in it", () => {
    for (const track of FAKE_CATALOG_TRACKS) {
      const song = sameSong(track);
      if (song) {
        expect(song.externalId, `${track.title} – ${track.artist}`).toBe(
          track.externalId
        );
      }
    }
  });
});
