// Zod schemas for the sessions module. Browser-safe: used by forms and by server actions.
import { z } from "zod";

const setlistItemSchema = z.object({
  /** Song id; songs added manually get a temporary `new-…` id until saved. */
  songId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200),
  coverUrl: z.string().optional(),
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
  setlist: z
    .array(setlistItemSchema)
    .refine(
      (items) => new Set(items.map((i) => i.songId)).size === items.length,
      "A song can be on the setlist only once"
    ),
});

export type SessionFormInput = z.infer<typeof sessionFormSchema>;
export type SetlistItemInput = z.infer<typeof setlistItemSchema>;

/** "Add manually" tab of the setlist builder. */
export const manualSongSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  artist: z.string().trim().min(1, "Artist is required").max(200),
});

export type ManualSongInput = z.infer<typeof manualSongSchema>;
