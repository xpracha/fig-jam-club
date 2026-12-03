import { describe, expect, it } from "vitest";

import { MOCK_SESSIONS } from "@/modules/sessions/mock";
import type {
  SessionState,
  SetlistSongSession,
} from "@/modules/sessions/types";
import type { CurrentUser } from "@/modules/users/types";

import { MOCK_SONGS } from "../mock";
import type { AgendaSong, SongSuggestion } from "../types";
import {
  canManageSongs,
  canVote,
  filterSongs,
  findDuplicate,
  listValues,
  sortPlayed,
  sortSuggestions,
  toAgenda,
} from "./agenda";

const MEMBER: CurrentUser = { id: "me", name: "Me", role: "member" };
const MANAGER: CurrentUser = { id: "boss", name: "Boss", role: "manager" };

const song = (id: number, overrides: Partial<AgendaSong> = {}): AgendaSong => ({
  id,
  title: `Song ${id}`,
  artist: "Artist",
  album: null,
  genre: "Rock",
  coverUrl: null,
  deezerId: id,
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
  songIds: number[]
): SetlistSongSession[] =>
  songIds.map((songId) => ({
    songId,
    sessionId: id,
    title: id,
    startsAt,
    status,
  }));

// removable — whether the viewer may remove the song
const removable = (
  input: AgendaSong,
  viewer: CurrentUser,
  setlistSongs: SetlistSongSession[] = []
) => toAgenda([input], setlistSongs, viewer).suggestions[0]?.removable;

// suggestion — a minimal suggestion row for sorting
const suggestion = (
  id: number,
  votes: number,
  title: string,
  suggestedAt: string
) => ({ id, votes, title, artist: "A", suggestedAt }) as SongSuggestion;

const ids = (rows: { id: number }[]) => rows.map(({ id }) => id);

describe("permissions", () => {
  it.each([
    ["guest", false, false],
    ["member", true, false],
    ["manager", true, true],
    ["admin", true, true],
    [undefined, false, false],
  ] as const)("%s → vote %s, manage %s", (role, vote, manage) => {
    expect(canVote(role)).toBe(vote);
    expect(canManageSongs(role)).toBe(manage);
  });
});

describe("toAgenda", () => {
  const setlistSongs = [
    ...session("old", "2026-09-01T19:00:00+02:00", "FINISHED", [1, 2]),
    ...session("recent", "2026-10-01T19:00:00+02:00", "FINISHED", [2]),
    ...session("next", "2026-12-01T19:00:00+01:00", "SIGNUPS_OPEN", [1, 3]),
    ...session("cancelled", "2026-12-08T19:00:00+01:00", "CANCELLED", [4]),
  ];
  const songs = [1, 2, 3, 4, 5].map((id) => song(id));
  const agenda = toAgenda(songs, setlistSongs, MEMBER);

  it("keeps songs on an upcoming setlist among suggestions, even if played before", () => {
    expect(ids(agenda.suggestions)).toEqual([1, 3, 4, 5]);
    expect(agenda.suggestions[0]?.onSetlist).toEqual({
      id: "next",
      title: "next",
      startsAt: "2026-12-01T19:00:00+01:00",
    });
  });

  it("does not count cancelled sessions as a setlist", () => {
    const cancelled = agenda.suggestions.find((row) => row.id === 4);
    expect(cancelled?.onSetlist).toBeNull();
  });

  it("moves played songs to the played list with their latest session", () => {
    expect(agenda.played).toEqual([
      expect.objectContaining({
        id: 2,
        timesPlayed: 2,
        lastPlayed: expect.objectContaining({ id: "recent" }),
      }),
    ]);
  });

  it("marks the viewer's votes and own suggestions", () => {
    const [row] = toAgenda(
      [
        song(1, {
          voterIds: ["me", "x"],
          suggestedBy: { id: "me", name: "Me", surname: "Self" },
        }),
      ],
      [],
      MEMBER
    ).suggestions;
    expect(row).toMatchObject({ votes: 2, voted: true, own: true });
  });
});

// removeBlock — what stops deleting the song, as the viewer sees it
const removeBlock = (
  input: AgendaSong,
  viewer: CurrentUser,
  setlistSongs: SetlistSongSession[] = []
) => toAgenda([input], setlistSongs, viewer).suggestions[0]?.removeBlock;

describe("removeBlock", () => {
  const own = { id: "me", name: "Me", surname: "Self" };

  it("ignores the author's own upvote", () => {
    expect(removeBlock(song(1, { suggestedBy: own }), MEMBER)).toBeNull();
    expect(
      removeBlock(song(1, { suggestedBy: own, voterIds: ["me"] }), MEMBER)
    ).toBeNull();
  });

  it("is 'voted' once someone else upvotes, for every viewer", () => {
    const voted = song(1, { suggestedBy: own, voterIds: ["me", "x"] });
    expect(removeBlock(voted, MEMBER)).toBe("voted");
    expect(removeBlock(voted, MANAGER)).toBe("voted");
  });

  it("is 'onSetlist' for a song on an upcoming setlist, even with votes", () => {
    const next = session(
      "next",
      "2026-12-01T19:00:00+01:00",
      "SIGNUPS_OPEN",
      [1]
    );
    expect(
      removeBlock(song(1, { suggestedBy: own, voterIds: ["x"] }), MEMBER, next)
    ).toBe("onSetlist");
  });
});

describe("removable", () => {
  const own = { id: "me", name: "Me", surname: "Self" };

  it("lets members delete their own suggestion until someone else votes", () => {
    // no votes at all (the author took their vote back)
    expect(removable(song(1, { suggestedBy: own }), MEMBER)).toBe(true);
    // only the author's own vote
    expect(
      removable(song(1, { suggestedBy: own, voterIds: ["me"] }), MEMBER)
    ).toBe(true);
    // someone else voted, with or without the author
    expect(
      removable(song(1, { suggestedBy: own, voterIds: ["x"] }), MEMBER)
    ).toBe(false);
    expect(
      removable(song(1, { suggestedBy: own, voterIds: ["me", "x"] }), MEMBER)
    ).toBe(false);
    // not the author
    expect(removable(song(1), MEMBER)).toBe(false);
  });

  it("lets managers remove any suggestion", () => {
    expect(removable(song(1, { voterIds: ["x", "y"] }), MANAGER)).toBe(true);
  });

  it("keeps songs on a setlist", () => {
    const next = session(
      "next",
      "2026-12-01T19:00:00+01:00",
      "SIGNUPS_OPEN",
      [1]
    );
    expect(removable(song(1), MANAGER, next)).toBe(false);
  });

  it("keeps songs on a draft setlist, even for members who can't see the draft", () => {
    const draft = session("draft", "2027-01-27T19:00:00+01:00", "DRAFT", [1]);
    const ownSong = song(1, { suggestedBy: own });
    const [row] = toAgenda([ownSong], draft, MEMBER).suggestions;
    expect(row).toMatchObject({
      removable: false,
      removeBlock: "onSetlist",
      onSetlist: null,
    });
    expect(
      toAgenda([ownSong], draft, MANAGER).suggestions[0]?.onSetlist
    ).toMatchObject({ id: "draft" });
  });

  it("does not let guests delete", () => {
    expect(
      removable(song(1, { suggestedBy: own }), { ...MEMBER, role: "guest" })
    ).toBe(false);
  });
});

describe("filterSongs", () => {
  const rows = [
    song(1, { title: "Zombie", artist: "The Cranberries", genre: "Rock" }),
    song(2, {
      title: "Valerie",
      artist: "Amy Winehouse",
      album: "Back to Black",
      genre: "Soul",
    }),
    song(3, { title: "Kolíbka", artist: "Tomáš Klus", genre: "Folk" }),
  ];
  const all = { q: "", genre: null, artist: null };

  it("searches title, artist and album, ignoring case and accents", () => {
    expect(ids(filterSongs(rows, { ...all, q: "zomb" }))).toEqual([1]);
    expect(ids(filterSongs(rows, { ...all, q: "black" }))).toEqual([2]);
    expect(ids(filterSongs(rows, { ...all, q: "tomas" }))).toEqual([3]);
  });

  it("filters by genre and artist", () => {
    expect(ids(filterSongs(rows, { ...all, genre: "Soul" }))).toEqual([2]);
    expect(
      ids(filterSongs(rows, { ...all, artist: "The Cranberries" }))
    ).toEqual([1]);
  });
});

describe("sorting", () => {
  const rows = [
    suggestion(1, 3, "B", "2026-10-02T10:00:00Z"),
    suggestion(2, 9, "C", "2026-10-01T10:00:00Z"),
    suggestion(3, 3, "A", "2026-10-03T10:00:00Z"),
  ];

  it("sorts suggestions by votes, ties by title", () => {
    expect(ids(sortSuggestions(rows, "votes"))).toEqual([2, 3, 1]);
  });

  it("sorts suggestions by newest", () => {
    expect(ids(sortSuggestions(rows, "newest"))).toEqual([3, 1, 2]);
  });

  it("sorts played songs by the latest session, then by votes", () => {
    const { played } = toAgenda(
      [
        song(1, { voterIds: ["a"] }),
        song(2, { voterIds: ["a", "b"] }),
        song(3),
      ],
      [
        ...session("sep", "2026-09-01T19:00:00+02:00", "FINISHED", [3]),
        ...session("oct", "2026-10-01T19:00:00+02:00", "FINISHED", [1, 2]),
      ],
      MEMBER
    );
    expect(ids(sortPlayed(played, "recent"))).toEqual([2, 1, 3]);
  });
});

describe("listValues", () => {
  it("lists distinct values alphabetically", () => {
    const rows = [
      song(1, { genre: "Rock" }),
      song(2, { genre: "Funk" }),
      song(3, { genre: "Rock" }),
      song(4, { genre: null }),
    ];
    expect(listValues(rows, "genre")).toEqual(["Funk", "Rock"]);
  });
});

describe("mock songs", () => {
  it("contain every song on a mocked setlist", () => {
    for (const { setlist } of MOCK_SESSIONS) {
      for (const { song: setlistSong } of setlist) {
        expect(
          MOCK_SONGS.find(({ id }) => id === setlistSong.id)
        ).toMatchObject({
          title: setlistSong.title,
          artist: setlistSong.artist,
        });
      }
    }
  });

  it("have unique ids", () => {
    expect(new Set(ids(MOCK_SONGS)).size).toBe(MOCK_SONGS.length);
  });
});

describe("findDuplicate", () => {
  const songs = [
    song(1, { title: "Kolíbka", artist: "Tomáš Klus", deezerId: null }),
    song(2, { title: "Zombie", artist: "The Cranberries", deezerId: 42 }),
  ];

  it("finds the same Deezer track", () => {
    expect(
      findDuplicate(songs, {
        deezerId: 42,
        title: "Zombie (Live)",
        artist: "X",
      })
    ).toBe(songs[1]);
  });

  it("finds the same title and artist, ignoring case, accents and spaces", () => {
    expect(
      findDuplicate(songs, {
        deezerId: null,
        title: " kolibka ",
        artist: "TOMAS KLUS",
      })
    ).toBe(songs[0]);
  });

  it("lets a different song or a cover by another artist through", () => {
    expect(
      findDuplicate(songs, {
        deezerId: 7,
        title: "Zombie",
        artist: "Bad Wolves",
      })
    ).toBeUndefined();
  });
});
