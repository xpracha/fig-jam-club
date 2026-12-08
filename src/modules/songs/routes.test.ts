import { describe, expect, it } from "vitest";

import { songsHref, sortHref } from "./routes";
import { parseAgendaParams } from "./schemas";

describe("parseAgendaParams", () => {
  it("cuts a long search instead of dropping it (Show it on a long title)", () => {
    const title = "x".repeat(150);
    expect(parseAgendaParams({ q: title }).q).toBe("x".repeat(100));
  });

  it("defaults to suggestions sorted by votes", () => {
    expect(parseAgendaParams({})).toEqual({
      tab: "suggestions",
      sort: "votes",
      dir: "desc",
      q: "",
      genre: null,
      artist: null,
    });
  });

  it("reads the played tab with its own sort", () => {
    expect(parseAgendaParams({ tab: "played", sort: "title" })).toMatchObject({
      tab: "played",
      sort: "title",
      dir: "asc",
    });
    expect(parseAgendaParams({ tab: "played" })).toMatchObject({
      sort: "date",
      dir: "desc",
    });
  });

  it("reads the direction, else the column's first direction", () => {
    expect(parseAgendaParams({ sort: "title", dir: "desc" })).toMatchObject({
      sort: "title",
      dir: "desc",
    });
    expect(parseAgendaParams({ sort: "votes" })).toMatchObject({
      dir: "desc",
    });
  });

  it("reads the on-setlist tab, soonest session first by default", () => {
    expect(parseAgendaParams({ tab: "on-setlist" })).toMatchObject({
      tab: "on-setlist",
      sort: "date",
      dir: "asc",
    });
    expect(
      parseAgendaParams({ tab: "on-setlist", sort: "votes" })
    ).toMatchObject({ sort: "date" });
  });

  it("falls back on unknown values instead of failing", () => {
    expect(
      parseAgendaParams({ tab: "nope", sort: "recent", dir: "up" })
    ).toMatchObject({
      tab: "suggestions",
      sort: "votes",
      dir: "desc",
    });
  });

  it("takes the first of repeated params and trims the search", () => {
    expect(
      parseAgendaParams({ genre: ["Rock", "Pop"], q: "  zombie " })
    ).toMatchObject({ genre: "Rock", q: "zombie" });
  });
});

describe("songsHref", () => {
  it("leaves defaults out of the URL", () => {
    expect(songsHref(parseAgendaParams({}))).toBe("/songs");
  });

  it("round-trips through parseAgendaParams", () => {
    const params = parseAgendaParams({
      q: "rock & roll",
      sort: "suggested",
      dir: "asc",
      genre: "Rock",
    });
    const href = songsHref(params);
    expect(href).toBe(
      "/songs?q=rock+%26+roll&sort=suggested&dir=asc&genre=Rock"
    );

    const search = new URL(href, "http://localhost").searchParams;
    expect(parseAgendaParams(Object.fromEntries(search))).toEqual(params);
  });
});

describe("sortHref", () => {
  const votes = parseAgendaParams({});

  it("sorts by another column in its first direction, keeping filters", () => {
    const filtered = parseAgendaParams({ q: "queen", genre: "Rock" });
    expect(sortHref(filtered, "title")).toBe(
      "/songs?q=queen&sort=title&genre=Rock"
    );
    expect(sortHref(votes, "suggested")).toBe("/songs?sort=suggested");
  });

  it("reverses the column the agenda is sorted by", () => {
    expect(sortHref(votes, "votes")).toBe("/songs?dir=asc");
    expect(sortHref(parseAgendaParams({ dir: "asc" }), "votes")).toBe("/songs");
  });

  it("starts the played tab's date column latest first", () => {
    const played = parseAgendaParams({ tab: "played", sort: "title" });
    expect(sortHref(played, "date")).toBe("/songs?tab=played");
  });
});
