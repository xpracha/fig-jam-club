// Queries and business logic for the songs module. Server-only: never import this from a client component.
import "server-only";
import { and, eq, inArray, ne, notInArray } from "drizzle-orm";
import { cache } from "react";

import { getSetlistSongSessions } from "@/modules/sessions/server";
import type { AgendaSong as SetlistCandidate } from "@/modules/sessions/types";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import {
  jamSession,
  setlistItem,
  song,
  songSuggestion,
  songVote,
  // `userTable`: `user` is the signed-in user in addSuggestion.
  user as userTable,
} from "@/server/db/schema";

import { catalogProvider } from "./catalog/provider";
import { findOrCreateSong, lookUpSong } from "./club-songs";
import type { NewSong } from "./club-songs";
import {
  filterSongs,
  findDuplicate,
  listValues,
  sortOnSetlist,
  sortPlayed,
  sortSuggestions,
  toAgenda,
} from "./lib/agenda";
import type { Agenda, AgendaData } from "./lib/agenda";
import { toAgendaSong, toClubSong, toVotedSong } from "./lib/rows";
import type { EditSuggestionInput, SuggestSongInput } from "./schemas";
import type {
  AgendaParams,
  AgendaSong,
  ClubSong,
  SongAgenda,
  SongAgendaCounts,
  SongState,
  SongSuggestion,
} from "./types";

// songOnSetlistIds — songs on the setlist of a session that isn't cancelled
const songOnSetlistIds = db
  .select({ songId: setlistItem.songId })
  .from(setlistItem)
  .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
  .where(notInArray(jamSession.status, ["CANCELLED"]));

// getAgendaData — every suggestion with its song, author and voters, every
// song on a setlist that isn't cancelled, and those setlists' sessions: three
// queries, not one per song. Songs kept only as the club's copy are left out.
// The club's song list is small, so the agenda logic in lib/agenda.ts runs on
// it in memory. cache(): the songs page reads it for the tab and for the
// track states, but it runs once per request.
const getAgendaData = cache(async (): Promise<AgendaData> => {
  const [suggestions, songs, setlistSongs] = await Promise.all([
    db.query.songSuggestion.findMany({
      with: {
        song: true,
        author: { columns: { id: true, name: true, surname: true } },
        votes: { columns: { userId: true } },
      },
    }),
    db.query.song.findMany({ where: inArray(song.id, songOnSetlistIds) }),
    getSetlistSongSessions(),
  ]);
  return {
    suggestions: suggestions.map(toAgendaSong),
    songs: songs.map(toClubSong),
    setlistSongs,
  };
});

const toCounts = (agenda: Agenda): SongAgendaCounts => ({
  suggestions: agenda.suggestions.length,
  "on-setlist": agenda.onSetlist.length,
  played: agenda.played.length,
});

// getAgendaTab — one tab of the agenda, filtered and sorted
export const getAgendaTab = async (
  params: AgendaParams,
  // Only for an approved viewer: the agenda is not public (#108, NFR-4).
  viewer: CurrentUser,
  now: Date
): Promise<SongAgenda> => {
  const agenda = toAgenda(await getAgendaData(), viewer, now);
  const counts = toCounts(agenda);

  switch (params.tab) {
    case "played": {
      return {
        tab: "played",
        params,
        rows: sortPlayed(
          filterSongs(agenda.played, params),
          params.sort,
          params.dir
        ),
        counts,
        genres: listValues(agenda.played, "genre"),
        artists: listValues(agenda.played, "artist"),
      };
    }
    case "on-setlist": {
      return {
        tab: "on-setlist",
        params,
        rows: sortOnSetlist(
          filterSongs(agenda.onSetlist, params),
          params.sort,
          params.dir
        ),
        counts,
        genres: listValues(agenda.onSetlist, "genre"),
        artists: listValues(agenda.onSetlist, "artist"),
      };
    }
    default: {
      return {
        tab: "suggestions",
        params,
        rows: sortSuggestions(
          filterSongs(agenda.suggestions, params),
          params.sort,
          params.dir
        ),
        counts,
        genres: listValues(agenda.suggestions, "genre"),
        artists: listValues(agenda.suggestions, "artist"),
      };
    }
  }
};

/**
 * Setlist candidates from the song agenda: the suggested songs, most-voted
 * first (JAM-2). Songs kept only as the club's copy, on setlists or played,
 * have no suggestion; the editor finds them by search instead.
 */
export const getSongAgenda = async (): Promise<SetlistCandidate[]> => {
  const rows = await db.query.songSuggestion.findMany({
    with: { song: true, votes: { columns: { userId: true } } },
  });
  return rows.map(toVotedSong).toSorted((a, b) => b.votes - a.votes);
};

// getSuggestion — one "Suggestions" row as the viewer sees it, or null when
// the song has no suggestion
export const getSuggestion = async (
  songId: string,
  viewer: CurrentUser,
  now: Date
): Promise<SongSuggestion | null> => {
  const { suggestions } = toAgenda(await getAgendaData(), viewer, now);
  return suggestions.find((suggestion) => suggestion.id === songId) ?? null;
};

// listAgendaSongs — every song the agenda shows, with where it is: in
// Suggestions, else On setlist, else Played
const listAgendaSongs = async (
  now: Date
): Promise<{ song: ClubSong; state: SongState }[]> => {
  const data = await getAgendaData();
  const agenda = toAgenda(data, undefined, now);
  const suggested = new Set(agenda.suggestions.map((row) => row.id));
  const onSetlist = new Set(agenda.onSetlist.map((row) => row.id));
  const played = new Map(agenda.played.map((row) => [row.id, row.lastPlayed]));
  const stateOf = (songId: string): SongState | null => {
    if (suggested.has(songId)) {
      return { tab: "suggestions" };
    }
    if (onSetlist.has(songId)) {
      return { tab: "on-setlist" };
    }
    const lastPlayed = played.get(songId);
    return lastPlayed ? { tab: "played", lastPlayed } : null;
  };
  // A suggested song on a draft's setlist is in both lists: keep it once.
  const songs = new Map(
    [...data.suggestions, ...data.songs].map((clubSong) => [
      clubSong.id,
      clubSong,
    ])
  );
  return [...songs.values()].flatMap((clubSong) => {
    const state = stateOf(clubSong.id);
    return state ? [{ song: clubSong, state }] : [];
  });
};

// toggleSongVote — adds or takes back the user's vote on the song's
// suggestion (SONG-4); a song without a suggestion can't be voted on
export const toggleSongVote = async (
  songId: string,
  userId: string
): Promise<void> => {
  await db.transaction(async (tx) => {
    const [suggestion] = await tx
      .select({ id: songSuggestion.id })
      .from(songSuggestion)
      .where(eq(songSuggestion.songId, songId));
    if (!suggestion) {
      return;
    }
    // Taking the vote back deletes it; if there was nothing to delete, vote.
    const removed = await tx
      .delete(songVote)
      .where(
        and(
          eq(songVote.suggestionId, suggestion.id),
          eq(songVote.userId, userId)
        )
      )
      .returning({ userId: songVote.userId });
    if (removed.length === 0) {
      await tx
        .insert(songVote)
        .values({ suggestionId: suggestion.id, userId })
        .onConflictDoNothing();
    }
  });
};

// removeSuggestion — deletes the song's suggestion with its votes (ON DELETE
// CASCADE) (SONG-1, SONG-9). The song stays as the club's copy (NFR-2), and
// so does its place on a draft's setlist.
export const removeSuggestion = async (songId: string): Promise<void> => {
  await db.delete(songSuggestion).where(eq(songSuggestion.songId, songId));
};

// getAgendaTrackStates — where the agenda has each music catalog track,
// by its id there, for the "Suggest a song" search (SONG-3)
export const getAgendaTrackStates = async (
  now: Date
): Promise<Record<string, SongState>> => {
  const songs = await listAgendaSongs(now);
  return Object.fromEntries(
    songs.flatMap(({ song: { externalSource, externalId }, state }) =>
      externalSource === catalogProvider.source && externalId !== null
        ? [[externalId, state]]
        : []
    )
  );
};

// getSongGenres — every genre of the club's songs, for picking one (SONG-2, JAM-2)
export const getSongGenres = async (): Promise<string[]> => {
  const rows = await db.selectDistinct({ genre: song.genre }).from(song);
  // Sorted here rather than in SQL: localeCompare orders accented letters properly.
  return rows
    .flatMap(({ genre }) => (genre === null ? [] : [genre]))
    .toSorted((a, b) => a.localeCompare(b));
};

export type EditSuggestionResult =
  | { ok: true }
  /** The song has no suggestion (anymore). */
  | { ok: false; reason: "notFound" }
  /** Another of the club's songs has that title and artist (SONG-3). */
  | { ok: false; reason: "duplicate"; existing: ClubSong };

// editSuggestion — a manager corrects a suggested song (SONG-9). A song added
// by hand gets the new title, artist, genre and link. A music catalog song
// only its genre: title and artist name the catalog track, whose cover and
// preview (SONG-8) are looked up by its id, so changing them would show one
// song's name with another's audio; the catalog gives it no link. The song
// row is the club's copy (NFR-2), so a draft setlist with it changes too.
export const editSuggestion = async (
  input: EditSuggestionInput
): Promise<EditSuggestionResult> => {
  const { songId } = input;
  const [row] = await db
    .select({ externalId: song.externalId })
    .from(song)
    .innerJoin(songSuggestion, eq(songSuggestion.songId, song.id))
    .where(eq(song.id, songId));
  if (!row) {
    return { ok: false, reason: "notFound" };
  }
  const genre = input.genre || null;
  if (row.externalId !== null) {
    await db.update(song).set({ genre }).where(eq(song.id, songId));
    return { ok: true };
  }

  // Matching ignores case and accents, which SQLite can't do, so it runs in
  // memory, against every club song, so that no two copies of one song split
  // its votes or plays (SONG-3).
  const others = await db.select().from(song).where(ne(song.id, songId));
  const existing = findDuplicate(others.map(toClubSong), {
    title: input.title,
    artist: input.artist,
    externalSource: null,
    externalId: null,
  });
  if (existing) {
    return { ok: false, reason: "duplicate", existing };
  }
  await db
    .update(song)
    .set({
      title: input.title,
      artist: input.artist,
      genre,
      link: input.link || null,
    })
    .where(eq(song.id, songId));
  return { ok: true };
};

export type AddSuggestionResult =
  | { ok: true; song: AgendaSong }
  | { ok: false; reason: "notFound" }
  /** The music catalog couldn't be asked about the track; try again later. */
  | { ok: false; reason: "unavailable" }
  /** In Suggestions or On setlist already (SONG-3). */
  | {
      ok: false;
      reason: "duplicate";
      existing: ClubSong;
      tab: "suggestions" | "on-setlist";
    };

// addSuggestion — adds the user's suggestion with their own upvote, unless the
// song is in Suggestions or On setlist already (SONG-1 … SONG-3). A played
// song is suggested again: it gets a new suggestion, votes from zero.
export const addSuggestion = async (
  input: SuggestSongInput,
  user: CurrentUser,
  now: Date
): Promise<AddSuggestionResult> => {
  const newSong = await lookUpSong(input).catch((error: unknown) => {
    console.error("Music catalog lookup failed", error);
    return "unavailable" as const;
  });
  if (newSong === "unavailable") {
    return { ok: false, reason: "unavailable" };
  }
  if (!newSong) {
    return { ok: false, reason: "notFound" };
  }
  return saveSuggestion(newSong, user, now);
};

// suggestAgain — a new suggestion of a song the club already has, e.g. a
// played one, by its id, with the user's upvote (SONG-7)
export const suggestAgain = async (
  songId: string,
  user: CurrentUser,
  now: Date
): Promise<AddSuggestionResult> => {
  const [row] = await db.select().from(song).where(eq(song.id, songId));
  if (!row) {
    return { ok: false, reason: "notFound" };
  }
  const { id: _id, ...newSong } = toClubSong(row);
  return saveSuggestion(newSong, user, now);
};

// saveSuggestion — saves the song's suggestion with the user's upvote, unless
// the song is in Suggestions or On setlist already
const saveSuggestion = async (
  newSong: NewSong,
  user: CurrentUser,
  now: Date
): Promise<AddSuggestionResult> => {
  // Matching ignores case and accents, which SQLite can't do, so it runs on the
  // loaded agenda; the unique song id of a suggestion still guards against a race.
  const shown = await listAgendaSongs(now);
  const taken = shown.flatMap((entry) =>
    entry.state.tab === "played" ? [] : [{ ...entry, tab: entry.state.tab }]
  );
  const existing = findDuplicate(
    taken.map((entry) => entry.song),
    newSong
  );
  const tab = taken.find((entry) => entry.song === existing)?.tab;
  if (existing && tab) {
    return { ok: false, reason: "duplicate", existing, tab };
  }

  // The song (reused when the club already has it, e.g. played, or kept from
  // a deleted suggestion or a draft's setlist), its suggestion and the
  // author's upvote are saved together or not at all (NFR-3).
  const added = await db.transaction(async (tx) => {
    const songId = await findOrCreateSong(tx, newSong);
    const [suggestion] = await tx
      .insert(songSuggestion)
      .values({ songId, suggestedBy: user.id })
      .onConflictDoNothing({ target: songSuggestion.songId })
      .returning();
    if (!suggestion) {
      // Someone suggested it since the check above.
      return { songId, suggestion: null, author: undefined };
    }
    await tx
      .insert(songVote)
      .values({ suggestionId: suggestion.id, userId: user.id });
    const [author] = await tx
      .select({
        id: userTable.id,
        name: userTable.name,
        surname: userTable.surname,
      })
      .from(userTable)
      .where(eq(userTable.id, user.id));
    return { songId, suggestion, author };
  });
  if (!added.suggestion) {
    return {
      ok: false,
      reason: "duplicate",
      existing: { ...newSong, id: added.songId },
      tab: "suggestions",
    };
  }
  return {
    ok: true,
    song: {
      ...newSong,
      id: added.songId,
      suggestedBy: added.author ?? null,
      suggestedAt: added.suggestion.suggestedAt.toISOString(),
      voterIds: [user.id],
    },
  };
};
