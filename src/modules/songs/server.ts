// Queries and business logic for the songs module. Server-only: never import this from a client component.
import "server-only";
import { and, eq, inArray, notInArray, or } from "drizzle-orm";

import { removedSongEmails } from "@/modules/sessions/lib/notifications";
import {
  getSetlistSongSessions,
  removeSongFromSetlists,
} from "@/modules/sessions/server";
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
import { sendEmails } from "@/server/email";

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
import { toCatalogueSong } from "./lib/rows";
import type { SuggestSongInput } from "./schemas";
import type {
  AgendaParams,
  AgendaSong,
  AgendaTab,
  SongAgenda,
  SongSuggestion,
} from "./types";

// songOnSetlistIds — songs on the setlist of a session that isn't cancelled
const songOnSetlistIds = db
  .select({ songId: setlistItem.songId })
  .from(setlistItem)
  .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
  .where(notInArray(jamSession.status, ["CANCELLED"]));

// getCatalogue — the songs of the agenda: every suggestion, and every song on
// a setlist that isn't cancelled (a manager's pick, or a played song), with
// the suggestion's author and voters, in one query (not one per song). Songs
// kept only as the club's copy are left out. The club's catalogue is small, so
// the agenda logic in lib/agenda.ts runs on it in memory.
// Until #88 a song without a suggestion still shows as a "Setlist pick".
const getCatalogue = async (): Promise<AgendaSong[]> => {
  const rows = await db.query.song.findMany({
    where: or(
      inArray(
        song.id,
        db.select({ songId: songSuggestion.songId }).from(songSuggestion)
      ),
      inArray(song.id, songOnSetlistIds)
    ),
    with: {
      suggestion: {
        with: {
          author: { columns: { id: true, name: true, surname: true } },
          votes: { columns: { userId: true } },
        },
      },
    },
  });
  return rows.map(toCatalogueSong);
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

// toggleSongVote — adds or takes back the user's vote on the song's
// suggestion (SONG-4). Until #88 a setlist pick can be voted on too: its first
// vote gives it a suggestion without an author.
export const toggleSongVote = async (
  songId: string,
  userId: string
): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx
      .insert(songSuggestion)
      .values({ songId, suggestedBy: null })
      .onConflictDoNothing({ target: songSuggestion.songId });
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

// removeSong — deletes the song's suggestion (SONG-1, SONG-9); the song itself
// stays as the club's copy (NFR-2).
// It comes off its setlists first, in the same transaction: for authors and
// managers there are none left (the action refuses a song on a setlist); an
// admin takes it off upcoming and draft ones, and its performers are signed
// out and emailed after the commit (JAM-8). A played song is refused
// (SessionChangeError).
export const removeSong = async (songId: string): Promise<void> => {
  const lost = await db.transaction(async (tx) => {
    const released = await removeSongFromSetlists(tx, songId);
    // Its votes go with it (ON DELETE CASCADE).
    await tx.delete(songSuggestion).where(eq(songSuggestion.songId, songId));
    return released;
  });
  await sendEmails(removedSongEmails(lost));
};

// getCatalogueTrackIds — ids of the music catalog tracks already in the
// song agenda, marked in the "Suggest a song" search instead of offered (SONG-3)
export const getCatalogueTrackIds = async (): Promise<string[]> => {
  const catalogue = await getCatalogue();
  return catalogue.flatMap(({ externalSource, externalId }) =>
    externalSource === catalogProvider.source && externalId !== null
      ? [externalId]
      : []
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

  // A song the club kept without a suggestion is reused, not copied again.
  const kept = findDuplicate(
    await db
      .select({
        id: song.id,
        title: song.title,
        artist: song.artist,
        externalSource: song.externalSource,
        externalId: song.externalId,
      })
      .from(song),
    newSong
  );

  // The song, its suggestion and the author's upvote are saved together or
  // not at all (NFR-3).
  const added = await db.transaction(async (tx) => {
    let songId = kept?.id;
    if (!songId) {
      const [inserted] = await tx
        .insert(song)
        .values(newSong)
        .returning({ id: song.id });
      songId = inserted?.id;
    }
    if (!songId) {
      throw new Error("The song wasn't saved");
    }
    const [suggestion] = await tx
      .insert(songSuggestion)
      .values({ songId, suggestedBy: user.id })
      .returning();
    if (!suggestion) {
      throw new Error("The suggestion wasn't saved");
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
