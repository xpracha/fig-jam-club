import { describe, expect, it } from "vitest";

import { manualSongSchema, suggestSongSchema } from "./schemas";

const manual = (overrides: Record<string, unknown> = {}) => ({
  title: "Our Own Jam",
  artist: "FI-g House Band",
  link: "",
  genre: "",
  ...overrides,
});

const linkOk = (link: string) =>
  manualSongSchema.safeParse(manual({ link })).success;

// Built from parts so the linter doesn't take it for a real script URL.
const SCRIPT_URL = ["javascript", "alert(1)"].join(":");

describe("manualSongSchema", () => {
  it("accepts a song without the optional link and genre", () => {
    expect(manualSongSchema.safeParse(manual()).success).toBe(true);
  });

  it("trims the fields", () => {
    expect(
      manualSongSchema.parse(
        manual({
          title: "  Jam ",
          link: " https://example.com ",
          genre: " Funk ",
        })
      )
    ).toMatchObject({
      title: "Jam",
      link: "https://example.com",
      genre: "Funk",
    });
  });

  it("requires a title and an artist", () => {
    const result = manualSongSchema.safeParse(
      manual({ title: " ", artist: "" })
    );
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      "Title is required",
      "Artist is required",
    ]);
  });

  it("accepts only full http(s) links", () => {
    expect(linkOk("https://example.com/jam")).toBe(true);
    expect(linkOk("http://example.com")).toBe(true);
    expect(linkOk("example.com")).toBe(false);
    // It ends up in <a href>, so no script or other protocols.
    expect(linkOk(SCRIPT_URL)).toBe(false);
    expect(linkOk("ftp://example.com/song.mp3")).toBe(false);
  });

  it("limits the genre length", () => {
    expect(
      manualSongSchema.safeParse(manual({ genre: "x".repeat(51) })).success
    ).toBe(false);
  });
});

describe("suggestSongSchema", () => {
  it("takes a catalog track by its id only", () => {
    expect(
      suggestSongSchema.parse({ source: "catalog", externalId: "42" })
    ).toEqual({ source: "catalog", externalId: "42" });
  });

  it("takes a manual song with its fields", () => {
    expect(
      suggestSongSchema.safeParse({ source: "manual", ...manual() }).success
    ).toBe(true);
  });

  it("refuses an unknown source or a missing catalog id", () => {
    expect(suggestSongSchema.safeParse({ source: "spotify" }).success).toBe(
      false
    );
    expect(suggestSongSchema.safeParse({ source: "catalog" }).success).toBe(
      false
    );
    expect(
      suggestSongSchema.safeParse({ source: "catalog", externalId: " " })
        .success
    ).toBe(false);
  });
});
