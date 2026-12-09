// Zod schemas for the songs module. Browser-safe: used by pages, forms and server actions.
import { z } from "zod";

import { MAX_QUERY_LENGTH } from "./constants";
import {
  FIRST_DIRS,
  ON_SETLIST_SORTS,
  PLAYED_SORTS,
  SORT_DIRS,
  SUGGESTION_SORTS,
} from "./types";
import type { AgendaParams } from "./types";

// A search param may repeat (?genre=a&genre=b); the first value wins.
const firstValue = (value: unknown) =>
  Array.isArray(value) ? value[0] : value;

const text = z.preprocess(firstValue, z.string().trim().min(1).optional());

// Unknown or malformed values fall back to the defaults instead of failing the page.
const agendaSearchSchema = z.object({
  tab: z.preprocess(
    firstValue,
    z.enum(["suggestions", "on-setlist", "played"]).catch("suggestions")
  ),
  q: z.preprocess(
    firstValue,
    // Cut, not dropped: "Show it" links a duplicate by its title, which may
    // be longer (manual titles allow 200 characters).
    z
      .string()
      .trim()
      .transform((q) => q.slice(0, MAX_QUERY_LENGTH))
      .catch("")
  ),
  sort: text.catch(undefined),
  dir: text.catch(undefined),
  genre: text.catch(undefined),
  artist: text.catch(undefined),
});

const isOneOf = <T extends string>(
  values: readonly T[],
  value: string | undefined
): value is T => values.some((candidate) => candidate === value);

// parseAgendaParams — the agenda's state from the /songs search params
export const parseAgendaParams = (
  searchParams: Record<string, string | string[] | undefined>
): AgendaParams => {
  const { tab, q, sort, dir, genre, artist } =
    agendaSearchSchema.parse(searchParams);
  const filters = { q, genre: genre ?? null, artist: artist ?? null };
  // Without a valid direction, the column's own first direction applies.
  const validDir = isOneOf(SORT_DIRS, dir) ? dir : undefined;

  switch (tab) {
    case "played": {
      const playedSort = isOneOf(PLAYED_SORTS, sort) ? sort : "date";
      return {
        ...filters,
        tab,
        sort: playedSort,
        dir: validDir ?? FIRST_DIRS.played[playedSort],
      };
    }
    case "on-setlist": {
      const onSetlistSort = isOneOf(ON_SETLIST_SORTS, sort) ? sort : "date";
      return {
        ...filters,
        tab,
        sort: onSetlistSort,
        dir: validDir ?? FIRST_DIRS["on-setlist"][onSetlistSort],
      };
    }
    default: {
      const suggestionSort = isOneOf(SUGGESTION_SORTS, sort) ? sort : "votes";
      return {
        ...filters,
        tab,
        sort: suggestionSort,
        dir: validDir ?? FIRST_DIRS.suggestions[suggestionSort],
      };
    }
  }
};

export const songIdSchema = z.object({
  songId: z.string().min(1),
});

export type SongIdInput = z.infer<typeof songIdSchema>;

// Only http(s): the link is rendered as an <a href>, so no "javascript:" URLs.
const optionalLink = z
  .string()
  .trim()
  .pipe(
    z.union([
      z.literal(""),
      z.url({
        protocol: /^https?$/u,
        error: "Enter a full link, e.g. https://…",
      }),
    ])
  );

/**
 * A song entered by hand (SONG-2, JAM-2). The setlist builder uses title and
 * artist; a suggestion also keeps the optional link and genre.
 */
export const manualSongSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  artist: z.string().trim().min(1, "Artist is required").max(200),
  link: optionalLink,
  genre: z.string().trim().max(50),
});

export type ManualSongInput = z.infer<typeof manualSongSchema>;

/**
 * A manager's edit of a suggested song (SONG-9): the same fields as a song
 * entered by hand. For a music catalog song only the genre is saved (see
 * editSuggestion in server.ts).
 */
export const editSuggestionSchema = manualSongSchema.extend({
  songId: z.string().min(1),
});

export type EditSuggestionInput = z.infer<typeof editSuggestionSchema>;

/** A track's id in the music catalog, as the browser sends it. */
export const catalogTrackIdSchema = z.string().trim().min(1).max(100);

/**
 * A new suggestion: a music catalog track by its id there (the server looks it
 * up, NFR-2) or a manual song.
 */
export const suggestSongSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("catalog"),
    externalId: catalogTrackIdSchema,
  }),
  manualSongSchema.extend({ source: z.literal("manual") }),
]);

export type SuggestSongInput = z.infer<typeof suggestSongSchema>;

/** GET /api/songs/search?q=…: the text to search the music catalog for. */
export const catalogSearchSchema = z.object({
  q: z.string().trim().max(MAX_QUERY_LENGTH),
});
