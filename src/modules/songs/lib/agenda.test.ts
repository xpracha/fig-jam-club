import { describe, expect, it } from "vitest";

import type {
  SessionState,
  SetlistSongSession,
} from "@/modules/sessions/types";
import type { CurrentUser } from "@/modules/users/types";

import type { AgendaSong, OnSetlistSong, SongSuggestion } from "../types";
import {
  denseRank,
  filterSongs,
  findDuplicate,
  isUpcoming,
  listValues,
  sortOnSetlist,
  sortPlayed,
  sortSuggestions,
  toAgenda,
  tookPlace,
} from "./agenda";

const MEMBER: CurrentUser = { id: "me", name: "Me", role: "member" };
const MANAGER: CurrentUser = { id: "boss", name: "Boss", role: "manager" };
/** Friday 4 December 2026, noon. */
const NOW = new Date("2026-12-04T12:00:00+01:00");

const song = (id: string, overrides: Partial<AgendaSong> = {}): AgendaSong => ({
  id,
  title: `Song ${id}`,
  artist: "Artist",
  album: null,
  genre: "Rock",
  coverUrl: null,
  externalSource: "deezer",
  externalId: id,
  link: null,
  suggestedBy: { id: "someone", name: "Some", surname: "One" },
  suggestedAt: "2026-10-01T10:00:00+02:00",
  voterIds: [],
  ...overrides,
});

// session — the setlist rows of one session, as `getSetlistSongSessions` returns them
const session = (
  id: string,
  startsAt: string,
  status: SessionState,
  songIds: string[]
): SetlistSongSession[] =>
  songIds.map((songId) => ({
    songId,
    sessionId: id,
    title: id,
    startsAt,
    status,
    performerIds: [],
  }));

// suggestionRow — the "Suggestions" row of one suggestion for the viewer
const suggestionRow = (
  input: AgendaSong,
  viewer: CurrentUser | undefined,
  setlistSongs: SetlistSongSession[] = []
) =>
  toAgenda({ suggestions: [input], songs: [], setlistSongs }, viewer, NOW)
    .suggestions[0];

// removable — whether the viewer may remove the song
const removable = (
  input: AgendaSong,
  viewer: CurrentUser | undefined,
  setlistSongs: SetlistSongSession[] = []
) => suggestionRow(input, viewer, setlistSongs)?.removable;

// suggestion — a minimal suggestion row for sorting
const suggestion = (
  id: string,
  votes: number,
  title: string,
  suggestedAt: string,
  more: Partial<SongSuggestion> = {}
) =>
  ({
    id,
    votes,
    title,
    artist: "A",
    genre: null,
    suggestedAt,
    ...more,
  }) as SongSuggestion;

const ids = (rows: { id: string }[]) => rows.map(({ id }) => id);

// voters — that many different voter ids
const voters = (count: number) =>
  Array.from({ length: count }, (_voter, index) => `v${index}`);

// ranks — each row's id with its place by votes
const ranks = (rows: SongSuggestion[]) =>
  rows.map(({ id, rank }) => [id, rank]);

// rankAll — the place of every count among all of them
const rankAll = (counts: number[]) => counts.map(denseRank(counts));

// timed — a session's start and state, for the date rules
const timed = (startsAt: string, status: SessionState) => ({
  startsAt,
  status,
});

// startingAt — a session reference that starts at the given time
const startingAt = (startsAt: string) => ({
  id: startsAt,
  title: "",
  startsAt,
});

describe("session dates", () => {
  const PAST = "2026-12-02T19:00:00+01:00";
  const NEXT = "2026-12-09T19:00:00+01:00";

  it("counts a published session as played once it started, finished or not", () => {
    expect(tookPlace(timed(PAST, "FINISHED"), NOW)).toBe(true);
    expect(tookPlace(timed(PAST, "SIGNUPS_OPEN"), NOW)).toBe(true);
    expect(tookPlace(timed(PAST, "SIGNUPS_CLOSED"), NOW)).toBe(true);
    expect(tookPlace(timed(NEXT, "SIGNUPS_OPEN"), NOW)).toBe(false);
  });

  it("never counts a draft or cancelled session as played", () => {
    expect(tookPlace(timed(PAST, "DRAFT"), NOW)).toBe(false);
    expect(tookPlace(timed(PAST, "CANCELLED"), NOW)).toBe(false);
  });

  it("counts only published sessions that haven't started as upcoming", () => {
    expect(isUpcoming(timed(NEXT, "SIGNUPS_OPEN"), NOW)).toBe(true);
    expect(isUpcoming(timed(NEXT, "SIGNUPS_CLOSED"), NOW)).toBe(true);
    expect(isUpcoming(timed(NEXT, "DRAFT"), NOW)).toBe(false);
    expect(isUpcoming(timed(NEXT, "CANCELLED"), NOW)).toBe(false);
    expect(isUpcoming(timed(PAST, "SIGNUPS_OPEN"), NOW)).toBe(false);
    // The start itself is still upcoming.
    expect(isUpcoming(timed(NOW.toISOString(), "SIGNUPS_OPEN"), NOW)).toBe(
      true
    );
  });
});

describe("toAgenda", () => {
  const setlistSongs = [
    ...session("old", "2026-09-01T19:00:00+02:00", "FINISHED", ["1", "2"]),
    ...session("recent", "2026-10-01T19:00:00+02:00", "FINISHED", ["2"]),
    // Took place, but nobody marked it finished.
    ...session("unfinished", "2026-12-02T19:00:00+01:00", "SIGNUPS_CLOSED", [
      "6",
    ]),
    ...session("next", "2026-12-09T19:00:00+01:00", "SIGNUPS_OPEN", ["1", "3"]),
    ...session("later", "2026-12-16T19:00:00+01:00", "SIGNUPS_OPEN", ["3"]),
    ...session("cancelled", "2026-11-11T19:00:00+01:00", "CANCELLED", ["4"]),
    ...session("old-draft", "2026-11-04T19:00:00+01:00", "DRAFT", ["5"]),
    ...session("draft", "2027-01-27T19:00:00+01:00", "DRAFT", ["7"]),
  ];
  const songs = ["1", "2", "3", "4", "5", "6", "7"].map((id) => song(id));
  const agenda = toAgenda(
    { suggestions: [song("7"), song("8")], songs, setlistSongs },
    MEMBER,
    NOW
  );

  it("lists the stored suggestions, also one on a draft's setlist", () => {
    expect(ids(agenda.suggestions)).toEqual(["7", "8"]);
  });

  it("lists songs on published upcoming setlists, with every session soonest first", () => {
    expect(agenda.onSetlist).toEqual([
      expect.objectContaining({
        id: "1",
        sessions: [expect.objectContaining({ id: "next" })],
      }),
      expect.objectContaining({
        id: "3",
        sessions: [
          { id: "next", title: "next", startsAt: "2026-12-09T19:00:00+01:00" },
          {
            id: "later",
            title: "later",
            startsAt: "2026-12-16T19:00:00+01:00",
          },
        ],
      }),
    ]);
  });

  it("lists played songs with their latest session, unfinished ones too", () => {
    expect(agenda.played).toEqual([
      expect.objectContaining({
        id: "1",
        timesPlayed: 1,
        lastPlayed: expect.objectContaining({ id: "old" }),
      }),
      expect.objectContaining({
        id: "2",
        timesPlayed: 2,
        lastPlayed: expect.objectContaining({ id: "recent" }),
      }),
      expect.objectContaining({
        id: "6",
        lastPlayed: expect.objectContaining({ id: "unfinished" }),
      }),
    ]);
  });

  it("tells where else a played song is, or null when it can be suggested again", () => {
    const alsoIn = new Map(agenda.played.map((row) => [row.id, row.alsoIn]));
    // "1" is on the next setlist; "2" and "6" are only played.
    expect(alsoIn.get("1")).toBe("on-setlist");
    expect(alsoIn.get("2")).toBeNull();
    const resuggested = toAgenda(
      { suggestions: [song("2")], songs, setlistSongs },
      MEMBER,
      NOW
    );
    expect(resuggested.played.find((row) => row.id === "2")?.alsoIn).toBe(
      "suggestions"
    );
  });

  it("puts songs of cancelled sessions and drafts in neither list", () => {
    for (const id of ["4", "5", "7"]) {
      expect(ids(agenda.onSetlist), id).not.toContain(id);
      expect(ids(agenda.played), id).not.toContain(id);
    }
  });

  it("marks the viewer's votes and own suggestions", () => {
    const row = suggestionRow(
      song("1", {
        voterIds: ["me", "x"],
        suggestedBy: { id: "me", name: "Me", surname: "Self" },
      }),
      MEMBER
    );
    expect(row).toMatchObject({ votes: 2, voted: true, own: true });
  });

  it("ranks suggestions by votes among all of them, kept by filters", () => {
    const { suggestions } = toAgenda(
      {
        suggestions: [
          song("1", { voterIds: voters(1), genre: "Soul" }),
          song("2", { voterIds: voters(3) }),
          song("3", { voterIds: voters(3), genre: "Soul" }),
        ],
        songs: [],
        setlistSongs: [],
      },
      MEMBER,
      NOW
    );
    expect(ranks(suggestions)).toEqual([
      ["1", 2],
      ["2", 1],
      ["3", 1],
    ]);
    const soul = filterSongs(suggestions, {
      q: "",
      genre: "Soul",
      artist: null,
    });
    expect(ranks(soul)).toEqual([
      ["1", 2],
      ["3", 1],
    ]);
  });
});

describe("denseRank", () => {
  it("gives equal vote counts the same place without skipping a number", () => {
    expect(rankAll([5, 5, 3])).toEqual([1, 1, 2]);
    expect(rankAll([7, 4, 4, 2])).toEqual([1, 2, 2, 3]);
    expect(rankAll([6, 2, 2])).toEqual([1, 2, 2]);
  });

  it("puts everyone first when all have the same votes", () => {
    expect(rankAll([0, 0, 0])).toEqual([1, 1, 1]);
  });

  it("doesn't depend on the order of the counts", () => {
    expect(rankAll([1, 3, 2, 3])).toEqual([3, 1, 2, 1]);
  });
});

// removeBlock — what stops the author deleting the song
const removeBlock = (input: AgendaSong, viewer: CurrentUser) =>
  suggestionRow(input, viewer)?.removeBlock;

describe("removeBlock", () => {
  const own = { id: "me", name: "Me", surname: "Self" };

  it("ignores the author's own upvote", () => {
    expect(removeBlock(song("1", { suggestedBy: own }), MEMBER)).toBeNull();
    expect(
      removeBlock(song("1", { suggestedBy: own, voterIds: ["me"] }), MEMBER)
    ).toBeNull();
  });

  it("is 'voted' once someone else upvotes, for every viewer", () => {
    const voted = song("1", { suggestedBy: own, voterIds: ["me", "x"] });
    expect(removeBlock(voted, MEMBER)).toBe("voted");
    expect(removeBlock(voted, MANAGER)).toBe("voted");
  });
});

describe("removable", () => {
  const own = { id: "me", name: "Me", surname: "Self" };

  it("lets members delete their own suggestion until someone else votes", () => {
    // no votes at all (the author took their vote back)
    expect(removable(song("1", { suggestedBy: own }), MEMBER)).toBe(true);
    // only the author's own vote
    expect(
      removable(song("1", { suggestedBy: own, voterIds: ["me"] }), MEMBER)
    ).toBe(true);
    // someone else voted, with or without the author
    expect(
      removable(song("1", { suggestedBy: own, voterIds: ["x"] }), MEMBER)
    ).toBe(false);
    expect(
      removable(song("1", { suggestedBy: own, voterIds: ["me", "x"] }), MEMBER)
    ).toBe(false);
    // not the author
    expect(removable(song("1"), MEMBER)).toBe(false);
  });

  it("lets managers and admins remove any suggestion (SONG-9)", () => {
    const voted = song("1", { voterIds: ["x", "y"] });
    expect(removable(voted, MANAGER)).toBe(true);
    expect(removable(voted, { ...MANAGER, role: "admin" })).toBe(true);
  });

  it("ignores setlists: a suggestion is never on a published one", () => {
    const draft = session("draft", "2027-01-27T19:00:00+01:00", "DRAFT", ["1"]);
    const played = session("old", "2026-09-01T19:00:00+02:00", "FINISHED", [
      "1",
    ]);
    const ownSong = song("1", { suggestedBy: own });
    expect(removable(ownSong, MEMBER, draft)).toBe(true);
    // Played before and suggested again.
    expect(removable(ownSong, MEMBER, played)).toBe(true);
  });

  it("does not let a viewer without a role delete", () => {
    expect(removable(song("1", { suggestedBy: own }), undefined)).toBe(false);
  });
});

describe("filterSongs", () => {
  const rows = [
    song("1", { title: "Zombie", artist: "The Cranberries", genre: "Rock" }),
    song("2", {
      title: "Valerie",
      artist: "Amy Winehouse",
      album: "Back to Black",
      genre: "Soul",
    }),
    song("3", { title: "Kolíbka", artist: "Tomáš Klus", genre: "Folk" }),
  ];
  const all = { q: "", genre: null, artist: null };

  it("searches title, artist and album, ignoring case and accents", () => {
    expect(ids(filterSongs(rows, { ...all, q: "zomb" }))).toEqual(["1"]);
    expect(ids(filterSongs(rows, { ...all, q: "black" }))).toEqual(["2"]);
    expect(ids(filterSongs(rows, { ...all, q: "tomas" }))).toEqual(["3"]);
  });

  it("filters by genre and artist", () => {
    expect(ids(filterSongs(rows, { ...all, genre: "Soul" }))).toEqual(["2"]);
    expect(
      ids(filterSongs(rows, { ...all, artist: "The Cranberries" }))
    ).toEqual(["1"]);
  });
});

describe("sorting", () => {
  const rows = [
    suggestion("1", 3, "B", "2026-10-02T10:00:00Z", {
      artist: "Zappa",
      genre: "Rock",
    }),
    suggestion("2", 9, "C", "2026-10-01T10:00:00Z", { artist: "Adele" }),
    suggestion("3", 3, "A", "2026-10-03T10:00:00Z", {
      artist: "Moby",
      genre: "Pop",
    }),
  ];

  it("sorts suggestions by votes either way, ties always by title A → Z", () => {
    expect(ids(sortSuggestions(rows, "votes", "desc"))).toEqual([
      "2",
      "3",
      "1",
    ]);
    expect(ids(sortSuggestions(rows, "votes", "asc"))).toEqual(["3", "1", "2"]);
  });

  it("sorts suggestions by when they were suggested", () => {
    expect(ids(sortSuggestions(rows, "suggested", "desc"))).toEqual([
      "3",
      "1",
      "2",
    ]);
    expect(ids(sortSuggestions(rows, "suggested", "asc"))).toEqual([
      "2",
      "1",
      "3",
    ]);
  });

  it("sorts by title, artist and genre, songs without a genre first", () => {
    expect(ids(sortSuggestions(rows, "title", "desc"))).toEqual([
      "2",
      "1",
      "3",
    ]);
    expect(ids(sortSuggestions(rows, "artist", "asc"))).toEqual([
      "2",
      "3",
      "1",
    ]);
    expect(ids(sortSuggestions(rows, "genre", "asc"))).toEqual(["2", "3", "1"]);
  });

  it("sorts played songs by the latest session, then by title", () => {
    const { played } = toAgenda(
      {
        suggestions: [],
        songs: [
          song("1", { title: "B" }),
          song("2", { title: "A" }),
          song("3", { title: "C" }),
        ],
        setlistSongs: [
          ...session("sep", "2026-09-01T19:00:00+02:00", "FINISHED", ["3"]),
          ...session("oct", "2026-10-01T19:00:00+02:00", "FINISHED", [
            "1",
            "2",
          ]),
        ],
      },
      MEMBER,
      NOW
    );
    expect(ids(sortPlayed(played, "date", "desc"))).toEqual(["2", "1", "3"]);
    expect(ids(sortPlayed(played, "date", "asc"))).toEqual(["3", "2", "1"]);
  });

  it("sorts songs on setlists by their next session, then by title", () => {
    const onSetlist = [
      {
        id: "1",
        title: "B",
        sessions: [startingAt("2026-12-16T19:00:00+01:00")],
      },
      {
        id: "2",
        title: "C",
        sessions: [startingAt("2026-12-09T19:00:00+01:00")],
      },
      {
        id: "3",
        title: "A",
        sessions: [startingAt("2026-12-16T19:00:00+01:00")],
      },
    ] as OnSetlistSong[];
    expect(ids(sortOnSetlist(onSetlist, "date", "asc"))).toEqual([
      "2",
      "3",
      "1",
    ]);
    expect(ids(sortOnSetlist(onSetlist, "date", "desc"))).toEqual([
      "3",
      "1",
      "2",
    ]);
  });
});

describe("listValues", () => {
  it("lists distinct values alphabetically", () => {
    const rows = [
      song("1", { genre: "Rock" }),
      song("2", { genre: "Funk" }),
      song("3", { genre: "Rock" }),
      song("4", { genre: null }),
    ];
    expect(listValues(rows, "genre")).toEqual(["Funk", "Rock"]);
  });
});

describe("findDuplicate", () => {
  const songs = [
    song("1", {
      title: "Kolíbka",
      artist: "Tomáš Klus",
      externalSource: null,
      externalId: null,
    }),
    song("2", { title: "Zombie", artist: "The Cranberries", externalId: "42" }),
  ];

  it("finds the same track of the same music catalog", () => {
    expect(
      findDuplicate(songs, {
        externalSource: "deezer",
        externalId: "42",
        title: "Zombie (Live)",
        artist: "X",
      })
    ).toBe(songs[1]);
  });

  it("finds the same title and artist, ignoring case, accents and spaces", () => {
    expect(
      findDuplicate(songs, {
        externalSource: null,
        externalId: null,
        title: " kolibka ",
        artist: "TOMAS KLUS",
      })
    ).toBe(songs[0]);
  });

  it("lets a different song or a cover by another artist through", () => {
    expect(
      findDuplicate(songs, {
        externalSource: "deezer",
        externalId: "7",
        title: "Zombie",
        artist: "Bad Wolves",
      })
    ).toBeUndefined();
  });

  it("keeps the same id from another music catalog apart", () => {
    expect(
      findDuplicate(songs, {
        externalSource: "spotify",
        externalId: "42",
        title: "Zombie (Live)",
        artist: "X",
      })
    ).toBeUndefined();
  });
});
