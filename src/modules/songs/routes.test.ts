import { describe, expect, it } from "vitest";

import { songsHref } from "./routes";
import { parseAgendaParams } from "./schemas";

describe("parseAgendaParams", () => {
  it("defaults to suggestions sorted by votes", () => {
    expect(parseAgendaParams({})).toEqual({
      tab: "suggestions",
      sort: "votes",
      q: "",
      genre: null,
      artist: null,
    });
  });

  it("reads the played tab with its own sort", () => {
    expect(parseAgendaParams({ tab: "played", sort: "title" })).toMatchObject({
      tab: "played",
      sort: "title",
    });
  });

  it("reads the on-setlist tab, soonest session first by default", () => {
    expect(parseAgendaParams({ tab: "on-setlist" })).toMatchObject({
      tab: "on-setlist",
      sort: "date",
    });
    expect(
      parseAgendaParams({ tab: "on-setlist", sort: "votes" })
    ).toMatchObject({ sort: "date" });
  });

  it("falls back on unknown values instead of failing", () => {
    expect(parseAgendaParams({ tab: "nope", sort: "recent" })).toMatchObject({
      tab: "suggestions",
      sort: "votes",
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
      sort: "newest",
      genre: "Rock",
    });
    const href = songsHref(params);
    expect(href).toBe("/songs?q=rock+%26+roll&sort=newest&genre=Rock");

    const search = new URL(href, "http://localhost").searchParams;
    expect(parseAgendaParams(Object.fromEntries(search))).toEqual(params);
  });
});
