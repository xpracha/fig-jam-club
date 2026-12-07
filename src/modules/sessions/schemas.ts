// Zod schemas for the sessions module. Browser-safe: used by forms and by server actions.
import { z } from "zod";

import { manualSongSchema } from "@/modules/songs/schemas";

import { hasDuplicateSongs } from "./lib/setlist";

const setlistItemSchema = z.object({
  /** Song id; songs added manually get a temporary `new-…` id until saved. */
  songId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200),
  coverUrl: z.string().optional(),
  // Same rules as a manually added song ("" when left empty).
  link: manualSongSchema.shape.link.optional(),
  genre: manualSongSchema.shape.genre.optional(),
  songKey: z.string().optional(),
  bpm: z.number().int().positive().optional(),
  slotCount: z.number().int().min(0),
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
    .max(500),
  instrumentIds: z.array(z.string()).min(1, "Offer at least one instrument"),
  setlist: z.array(setlistItemSchema).refine(
    (items) =>
      !hasDuplicateSongs(
        items.map(({ songId, title, artist }) => ({
          id: songId,
          title,
          artist,
        }))
      ),
    "A song can be on the setlist only once"
  ),
});

export type SessionFormInput = z.infer<typeof sessionFormSchema>;
export type SetlistItemInput = z.infer<typeof setlistItemSchema>;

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
export type SlotChangeInput = z.infer<typeof slotChangeSchema>;
