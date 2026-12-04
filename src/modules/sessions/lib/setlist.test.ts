import { describe, expect, it } from "vitest";

import { hasDuplicateSongs, isOnSetlist } from "./setlist";

const SUPERSTITION = {
  id: "superstition",
  title: "Superstition",
  artist: "Stevie Wonder",
};

describe("isOnSetlist", () => {
  it("matches the same id", () => {
    expect(isOnSetlist([SUPERSTITION], { ...SUPERSTITION })).toBe(true);
  });

  it("matches the same song under another id, ignoring case and accents", () => {
    expect(
      isOnSetlist([SUPERSTITION], {
        id: "deezer-3000102",
        title: " superstition ",
        artist: "Stévie Wonder",
      })
    ).toBe(true);
  });

  it("keeps a different version or artist apart", () => {
    expect(
      isOnSetlist([SUPERSTITION], {
        id: "deezer-3100001",
        title: "Superstition (Live)",
        artist: "Stevie Wonder",
      })
    ).toBe(false);
    expect(
      isOnSetlist([SUPERSTITION], {
        id: "deezer-3100002",
        title: "Superstition",
        artist: "Jeff Beck",
      })
    ).toBe(false);
  });
});

describe("hasDuplicateSongs", () => {
  it("finds an agenda song added again from Deezer", () => {
    expect(
      hasDuplicateSongs([
        SUPERSTITION,
        {
          id: "deezer-3000102",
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
        { id: "september", title: "September", artist: "Earth, Wind & Fire" },
      ])
    ).toBe(false);
  });
});
