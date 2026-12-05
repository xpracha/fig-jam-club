// Queries and business logic for the songs module. Server-only: never import this from a client component.
import "server-only";
import { and, eq, ne } from "drizzle-orm";

import type { SetlistSongSession } from "@/modules/sessions/types";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import {
  jamSession,
  setlistItem,
  song,
  songVote,
  // `userTable`: `user` is the signed-in user in addSuggestion.
  user as userTable,
} from "@/server/db/schema";

import { catalogProvider } from "./catalog/provider";
import { musicCatalog } from "./catalog/server";
import {
  filterSongs,
  findDuplicate,
  listValues,
  sortPlayed,
  sortSuggestions,
  toAgenda,
} from "./lib/agenda";
import type { SuggestSongInput } from "./schemas";
import type {
  AgendaParams,
  AgendaSong,
  AgendaTab,
  SongAgenda,
  SongSuggestion,
} from "./types";

// getCatalogue — every song with its author and voters, in one query (not one per song).
// The club's catalogue is small, so the agenda logic in lib/agenda.ts runs on it in memory.
const getCatalogue = async (): Promise<AgendaSong[]> => {
  const rows = await db.query.song.findMany({
    with: {
      author: { columns: { id: true, name: true, surname: true } },
      votes: { columns: { userId: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    artist: row.artist,
    album: row.album,
    genre: row.genre,
    coverUrl: row.coverUrl,
    externalSource: row.externalSource,
    externalId: row.externalId,
    link: row.link,
    suggestedBy: row.author ?? null,
    suggestedAt: row.createdAt.toISOString(),
    voterIds: row.votes.map((vote) => vote.userId),
  }));
};

// getSetlistSongSessions — every song on the setlist of a session that isn't
// cancelled, drafts included, for agenda rules that must not depend on who asks.
// Read here rather than through sessions/server.ts, which doesn't use the
// database yet; switch to that one once it does.
const getSetlistSongSessions = async (): Promise<SetlistSongSession[]> => {
  const rows = await db
    .select({
      songId: setlistItem.songId,
      sessionId: jamSession.id,
      title: jamSession.title,
      startsAt: jamSession.startsAt,
      status: jamSession.status,
    })
    .from(setlistItem)
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .where(ne(jamSession.status, "CANCELLED"));
  return rows.map(({ startsAt, ...row }) => ({
    ...row,
    startsAt: startsAt.toISOString(),
  }));
};

// getAgendaTab — one tab of the agenda, filtered and sorted
export const getAgendaTab = async (
  params: AgendaParams,
  viewer?: CurrentUser
): Promise<SongAgenda> => {
  const [catalogue, setlistSongs] = await Promise.all([
    getCatalogue(),
    getSetlistSongSessions(),
  ]);
  const { suggestions, played } = toAgenda(catalogue, setlistSongs, viewer);
  const counts = { suggestions: suggestions.length, played: played.length };

  if (params.tab === "played") {
    return {
      tab: "played",
      rows: sortPlayed(filterSongs(played, params), params.sort),
      counts,
      genres: listValues(played, "genre"),
      artists: listValues(played, "artist"),
    };
  }

  const shown = params.hideOnSetlist
    ? suggestions.filter((row) => row.onSetlist === null)
    : suggestions;
  return {
    tab: "suggestions",
    rows: sortSuggestions(filterSongs(shown, params), params.sort),
    counts,
    genres: listValues(suggestions, "genre"),
    artists: listValues(suggestions, "artist"),
  };
};

// getSuggestion — one "Suggestions" row as the viewer sees it, or null
export const getSuggestion = async (
  songId: string,
  viewer: CurrentUser
): Promise<SongSuggestion | null> => {
  const [catalogue, setlistSongs] = await Promise.all([
    getCatalogue(),
    getSetlistSongSessions(),
  ]);
  const { suggestions } = toAgenda(catalogue, setlistSongs, viewer);
  return suggestions.find((suggestion) => suggestion.id === songId) ?? null;
};

// toggleSongVote — adds or takes back the user's vote (SONG-4)
export const toggleSongVote = async (
  songId: string,
  userId: string
): Promise<void> => {
  // Taking the vote back deletes it; if there was nothing to delete, vote.
  const removed = await db
    .delete(songVote)
    .where(and(eq(songVote.songId, songId), eq(songVote.userId, userId)))
    .returning({ songId: songVote.songId });
  if (removed.length === 0) {
    await db.insert(songVote).values({ songId, userId }).onConflictDoNothing();
  }
};

// removeSong — deletes a suggestion from the catalogue (SONG-1, SONG-9)
export const removeSong = async (songId: string): Promise<void> => {
  // Its votes go with it (ON DELETE CASCADE).
  await db.delete(song).where(eq(song.id, songId));
};

// getCatalogueTrackIds — ids of the music catalog tracks already in the
// club's catalogue, marked in the "Suggest a song" search instead of offered (SONG-3)
export const getCatalogueTrackIds = async (): Promise<string[]> => {
  const rows = await db
    .select({ externalId: song.externalId })
    .from(song)
    .where(eq(song.externalSource, catalogProvider.source));
  return rows.flatMap(({ externalId }) =>
    externalId === null ? [] : [externalId]
  );
};

// getSongGenres — every genre in the catalogue, for picking one (SONG-2, JAM-2)
export const getSongGenres = async (): Promise<string[]> => {
  const rows = await db.selectDistinct({ genre: song.genre }).from(song);
  // Sorted here rather than in SQL: localeCompare orders accented letters properly.
  return rows
    .flatMap(({ genre }) => (genre === null ? [] : [genre]))
    .toSorted((a, b) => a.localeCompare(b));
};

/** The new song without what the catalogue adds (id, author, votes). */
type NewSong = Omit<
  AgendaSong,
  "id" | "suggestedBy" | "suggestedAt" | "voterIds"
>;

// toNewSong — a music catalog track looked up by id (NFR-2) or a manual song (SONG-2)
const toNewSong = async (input: SuggestSongInput): Promise<NewSong | null> => {
  if (input.source === "manual") {
    return {
      title: input.title,
      artist: input.artist,
      album: null,
      genre: input.genre || null,
      coverUrl: null,
      externalSource: null,
      externalId: null,
      link: input.link || null,
    };
  }
  const track = await musicCatalog.getTrack(input.externalId);
  return track
    ? { ...track, externalSource: catalogProvider.source, link: null }
    : null;
};

export type AddSuggestionResult =
  | { ok: true; song: AgendaSong }
  | { ok: false; reason: "notFound" }
  /** The music catalog couldn't be asked about the track; try again later. */
  | { ok: false; reason: "unavailable" }
  | { ok: false; reason: "duplicate"; existing: AgendaSong; tab: AgendaTab };

// addSuggestion — adds the user's suggestion with their own upvote, unless the
// song is already in the catalogue (SONG-1 … SONG-3)
export const addSuggestion = async (
  input: SuggestSongInput,
  user: CurrentUser
): Promise<AddSuggestionResult> => {
  const newSong = await toNewSong(input).catch((error: unknown) => {
    console.error("Music catalog lookup failed", error);
    return "unavailable" as const;
  });
  if (newSong === "unavailable") {
    return { ok: false, reason: "unavailable" };
  }
  if (!newSong) {
    return { ok: false, reason: "notFound" };
  }

  // Matching ignores case and accents, which SQLite can't do, so it runs on the
  // loaded catalogue; the unique external source and id still guard against a race.
  const catalogue = await getCatalogue();
  const existing = findDuplicate(catalogue, newSong);
  if (existing) {
    const setlistSongs = await getSetlistSongSessions();
    const { played } = toAgenda(catalogue, setlistSongs, user);
    const tab = played.some((row) => row.id === existing.id)
      ? "played"
      : "suggestions";
    return { ok: false, reason: "duplicate", existing, tab };
  }

  // The song and the author's upvote are saved together or not at all.
  const added = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(song)
      .values({ ...newSong, suggestedBy: user.id })
      .returning();
    await tx.insert(songVote).values({ songId: row.id, userId: user.id });
    const [author] = await tx
      .select({
        id: userTable.id,
        name: userTable.name,
        surname: userTable.surname,
      })
      .from(userTable)
      .where(eq(userTable.id, user.id));
    return { row, author };
  });
  return {
    ok: true,
    song: {
      ...newSong,
      id: added.row.id,
      suggestedBy: added.author ?? null,
      suggestedAt: added.row.createdAt.toISOString(),
      voterIds: [user.id],
    },
  };
};
