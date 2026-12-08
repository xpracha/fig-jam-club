// Zod schemas for the sessions module. Browser-safe: used by forms and by server actions.
import { z } from "zod";

import {
  catalogTrackIdSchema,
  manualSongSchema,
} from "@/modules/songs/schemas";

import { hasDuplicateSongs } from "./lib/setlist";
import type { SetlistSong } from "./lib/setlist";

/** The most players one slot can take. */
export const SLOT_CAPACITY_MAX = 50;

/** The most listeners a session can take. */
export const LISTENER_CAPACITY_MAX = 500;

/**
 * One instrument slot on a setlist song (JAM-3): a category with how many can
 * play it. Two guitars are one Guitar slot with capacity 2.
 */
export const setlistSlotSchema = z.object({
  categoryId: z.string().min(1),
  capacity: z
    .number({ error: "Enter a number" })
    .int("Enter a whole number")
    .min(1, "At least 1")
    .max(SLOT_CAPACITY_MAX),
});

export type SetlistSlotInput = z.infer<typeof setlistSlotSchema>;

// What every setlist item shows, whatever its source.
const setlistSongFields = {
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200),
  coverUrl: z.string().optional(),
  // Same rules as a manually added song ("" when left empty).
  link: manualSongSchema.shape.link.optional(),
  genre: manualSongSchema.shape.genre.optional(),
  songKey: z.string().optional(),
  bpm: z.number().int().positive().optional(),
  slots: z
    .array(setlistSlotSchema)
    .refine(
      (slots) => new Set(slots.map((s) => s.categoryId)).size === slots.length,
      "One slot per instrument on a song"
    ),
};

/**
 * A setlist item by where its song comes from (JAM-2): a song the club
 * already has (`song`), a music catalog track (`catalog`) or a song entered by
 * hand (`manual`). The server looks catalog tracks up itself (NFR-2) and finds
 * catalog and manual songs in the club's songs, or adds them, when the session
 * is saved. Only `song` items carry a song id.
 */
const setlistItemSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("song"),
    songId: z.string().min(1),
    /** The song's music catalog track, to spot the same track picked again. */
    externalId: z.string().optional(),
    ...setlistSongFields,
  }),
  z.object({
    source: z.literal("catalog"),
    externalId: catalogTrackIdSchema,
    ...setlistSongFields,
  }),
  z.object({ source: z.literal("manual"), ...setlistSongFields }),
]);

export type SetlistItemInput = z.infer<typeof setlistItemSchema>;

/** The Edit song dialog (JAM-5): key and tempo as typed, "" when left empty. */
export const songDetailsSchema = z.object({
  songKey: z.string().trim().max(12, "At most 12 characters"),
  bpm: z
    .string()
    .trim()
    .regex(/^\d*$/u, "Enter a whole number")
    .refine(
      (bpm) => bpm === "" || (Number(bpm) >= 20 && Number(bpm) <= 400),
      "Between 20 and 400 BPM"
    ),
});

export type SongDetailsInput = z.infer<typeof songDetailsSchema>;

// Omit for each member of a union, keeping it a discriminated union.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/** A song picked for the setlist, before the editor adds key, tempo and slots. */
export type SetlistSongPick = DistributiveOmit<
  SetlistItemInput,
  "songKey" | "bpm" | "slots"
>;

// toSetlistSong — what tells a setlist item apart from the others
export const toSetlistSong = (item: SetlistSongPick): SetlistSong => ({
  songId: item.source === "song" ? item.songId : undefined,
  externalId: item.source === "manual" ? undefined : item.externalId,
  title: item.title,
  artist: item.artist,
});

export const sessionFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  theme: z.string().trim().max(100),
  description: z.string().trim().max(2000),
  // datetime-local value, interpreted as Europe/Prague time (NFR-7).
  startsAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/u, "Pick a date and time"),
  venue: z.string().trim().min(1, "Venue is required").max(200),
  listenerCapacity: z
    .number({ error: "Enter a number" })
    .int("Enter a whole number")
    .min(0, "Can't be negative")
    .max(LISTENER_CAPACITY_MAX),
  setlist: z
    .array(setlistItemSchema)
    .refine(
      (items) => !hasDuplicateSongs(items.map(toSetlistSong)),
      "A song can be on the setlist only once"
    ),
});

export type SessionFormInput = z.infer<typeof sessionFormSchema>;
export const sessionStateActionSchema = z.object({
  id: z.string().min(1),
  action: z.enum([
    "publish",
    "closeSignups",
    "reopenSignups",
    "finish",
    "cancel",
  ]),
});

export const SESSION_STATES = [
  "DRAFT",
  "SIGNUPS_OPEN",
  "SIGNUPS_CLOSED",
  "FINISHED",
  "CANCELLED",
] as const;

/** Rows per page of the sessions management table. */
export const MANAGED_SESSIONS_PAGE_SIZE = 20;

// One filter value from the URL; anything invalid falls back to the default.
const fallback = <T extends z.ZodType>(schema: T, value: z.output<T>) =>
  schema.catch(value);

/** Columns the sessions management table can be sorted by. */
export const MANAGED_SESSION_SORTS = [
  "title",
  "date",
  "status",
  "manager",
  "songs",
  "slots",
  "listeners",
] as const;

export type ManagedSessionSort = (typeof MANAGED_SESSION_SORTS)[number];

/** Filters and sorting of the sessions management page, kept in the URL (#55). */
export const managedSessionsFiltersSchema = z.object({
  status: fallback(z.enum(["all", ...SESSION_STATES]), "all"),
  time: fallback(z.enum(["all", "upcoming", "past"]), "all"),
  manager: fallback(z.enum(["all", "mine"]), "all"),
  q: fallback(z.string().trim().max(100), ""),
  // null: upcoming soonest first, then past latest first.
  sort: fallback(z.enum(MANAGED_SESSION_SORTS).nullable(), null),
  dir: fallback(z.enum(["asc", "desc"]), "asc"),
  page: fallback(z.coerce.number().int().min(1), 1),
});

export type ManagedSessionsFilters = z.infer<
  typeof managedSessionsFiltersSchema
>;

/** Filters from the page's search params; repeated params use the first value. */
export const parseManagedSessionsFilters = (
  params: Record<string, string | string[] | undefined>
): ManagedSessionsFilters =>
  managedSessionsFiltersSchema.parse(
    Object.fromEntries(
      Object.entries(params).map(([key, value]) => [
        key,
        Array.isArray(value) ? value[0] : value,
      ])
    )
  );

/** What a slot button does: sign up, sign out, join or leave the queue. */
export const SLOT_CHANGES = [
  "signUp",
  "signOut",
  "joinQueue",
  "leaveQueue",
] as const;

/** One change to a song × instrument slot of a session, as sent by the slot buttons. */
export const slotChangeSchema = z.object({
  kind: z.enum(SLOT_CHANGES),
  sessionId: z.string().min(1),
  itemId: z.string().min(1),
  instrument: z.string().min(1),
});

export type SlotChange = (typeof SLOT_CHANGES)[number];

// listenerChangeSchema — register to listen at a session or stop (LIST-1)
export const listenerChangeSchema = z.object({
  kind: z.enum(["join", "leave"]),
  sessionId: z.string().min(1),
});
export type SlotChangeInput = z.infer<typeof slotChangeSchema>;
