import { describe, expect, it } from "vitest";

import { hasDuplicateSongs, isOnSetlist, withSlots } from "./setlist";

const SUPERSTITION = {
  songId: "song-superstition",
  externalId: "2505668",
  title: "Superstition",
  artist: "Stevie Wonder",
};

describe("isOnSetlist", () => {
  it("matches the same club song", () => {
    expect(
      isOnSetlist([SUPERSTITION], {
        songId: "song-superstition",
        title: "Superstition (renamed)",
        artist: "Stevie Wonder",
      })
    ).toBe(true);
  });

  it("matches the same music catalog track under another title", () => {
    expect(
      isOnSetlist([SUPERSTITION], {
        externalId: "2505668",
        title: "Superstition (Single Version)",
        artist: "Stevie Wonder",
      })
    ).toBe(true);
  });

  it("matches the same title and artist, ignoring case and accents", () => {
    expect(
      isOnSetlist([SUPERSTITION], {
        title: " superstition ",
        artist: "Stévie Wonder",
      })
    ).toBe(true);
  });

  it("keeps a different version or artist apart", () => {
    expect(
      isOnSetlist([SUPERSTITION], {
        externalId: "3100001",
        title: "Superstition (Live)",
        artist: "Stevie Wonder",
      })
    ).toBe(false);
    expect(
      isOnSetlist([SUPERSTITION], {
        externalId: "3100002",
        title: "Superstition",
        artist: "Jeff Beck",
      })
    ).toBe(false);
  });
});

describe("hasDuplicateSongs", () => {
  it("finds an agenda song added again from the music catalog", () => {
    expect(
      hasDuplicateSongs([
        SUPERSTITION,
        {
          externalId: "2505668",
          title: "Superstition",
          artist: "Stevie Wonder",
        },
      ])
    ).toBe(true);
  });

  it("accepts distinct songs", () => {
    expect(
      hasDuplicateSongs([
        SUPERSTITION,
        { title: "September", artist: "Earth, Wind & Fire" },
      ])
    ).toBe(false);
  });
});

describe("withSlots", () => {
  it("adds the instruments a song lacks and keeps the slots it has", () => {
    expect(
      withSlots(
        [{ categoryId: "guitar", capacity: 2 }],
        [
          { categoryId: "guitar", capacity: 1 },
          { categoryId: "drums", capacity: 1 },
        ]
      )
    ).toEqual([
      { categoryId: "guitar", capacity: 2 },
      { categoryId: "drums", capacity: 1 },
    ]);
  });
});
