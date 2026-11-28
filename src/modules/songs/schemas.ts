// Zod schemas for the songs module. Browser-safe: used by pages, forms and server actions.
import { z } from "zod";

import { PLAYED_SORTS, SUGGESTION_SORTS } from "./types";
import type { AgendaParams } from "./types";

const MAX_QUERY_LENGTH = 100;

// A search param may repeat (?genre=a&genre=b); the first value wins.
const firstValue = (value: unknown) =>
  Array.isArray(value) ? value[0] : value;

const text = z.preprocess(firstValue, z.string().trim().min(1).optional());

// Unknown or malformed values fall back to the defaults instead of failing the page.
const agendaSearchSchema = z.object({
  tab: z.preprocess(
    firstValue,
    z.enum(["suggestions", "played"]).catch("suggestions")
  ),
  q: z.preprocess(
    firstValue,
    z.string().trim().max(MAX_QUERY_LENGTH).catch("")
  ),
  sort: text.catch(undefined),
  genre: text.catch(undefined),
  artist: text.catch(undefined),
  hide: z.preprocess(firstValue, z.literal("1").optional().catch(undefined)),
});

const isOneOf = <T extends string>(
  values: readonly T[],
  value: string | undefined
): value is T => values.some((candidate) => candidate === value);

// parseAgendaParams — the agenda's state from the /songs search params
export const parseAgendaParams = (
  searchParams: Record<string, string | string[] | undefined>
): AgendaParams => {
  const { tab, q, sort, genre, artist, hide } =
    agendaSearchSchema.parse(searchParams);
  const filters = { q, genre: genre ?? null, artist: artist ?? null };

  if (tab === "played") {
    return {
      ...filters,
      tab,
      sort: isOneOf(PLAYED_SORTS, sort) ? sort : "recent",
    };
  }
  return {
    ...filters,
    tab,
    sort: isOneOf(SUGGESTION_SORTS, sort) ? sort : "votes",
    hideOnSetlist: hide === "1",
  };
};

export const songIdSchema = z.object({
  songId: z.number().int().positive(),
});

export type SongIdInput = z.infer<typeof songIdSchema>;
