import { toSong } from "@/modules/songs/lib/rows";
import type { SongRow } from "@/modules/songs/lib/rows";
import type {
  instrumentCategory,
  jamSession,
  performerSignup,
  setlistItem,
  slot,
  user,
} from "@/server/db/schema";

import { toClubLocal } from "../state";
import type {
  EditableSession,
  SessionDetail,
  SessionSummary,
  SetlistEntry,
  SetlistItem,
  SetlistSlot,
} from "../types";

// ─── Session page and lists ───

// SessionRow — a jam session as stored
export type SessionRow = typeof jamSession.$inferSelect;

// SignupRow — a sign-up with the person who signed up
export type SignupRow = typeof performerSignup.$inferSelect & {
  user: typeof user.$inferSelect;
};

// SlotRow — a slot with its instrument category and sign-ups
export type SlotRow = typeof slot.$inferSelect & {
  category: typeof instrumentCategory.$inferSelect;
  signups: SignupRow[];
};

// SetlistRow — a setlist item with its song and slots
export type SetlistRow = typeof setlistItem.$inferSelect & {
  song: SongRow;
  slots: SlotRow[];
};

// SessionDetailRow — a jam session with its whole setlist
export type SessionDetailRow = SessionRow & { setlist: SetlistRow[] };

// toSessionSummary — session row to the fields every session list shows
export const toSessionSummary = (row: SessionRow): SessionSummary => ({
  id: row.id,
  title: row.title,
  startsAt: row.startsAt.toISOString(),
  venue: row.venue,
  venueShort: row.venueShort,
  status: row.status,
});

// byQueueOrder — a slot's or a session's queue order: by position; ties
// (which shouldn't happen) by who came first
export const byQueueOrder = <T extends { position: number; createdAt: Date }>(
  a: T,
  b: T
) => a.position - b.position || a.createdAt.getTime() - b.createdAt.getTime();

// toSetlistSlot — slot row to a slot with its players and queue. The status
// isn't stored: the first `capacity` sign-ups in queue order play, the rest
// are substitutes (SIGN-1, SIGN-2).
const toSetlistSlot = (row: SlotRow): SetlistSlot => {
  const people = row.signups.toSorted(byQueueOrder).map(({ user: person }) => ({
    id: person.id,
    name: person.name,
    surname: person.surname,
  }));
  return {
    instrument: row.category.name,
    capacity: row.capacity,
    players: people.slice(0, row.capacity),
    queue: people.slice(row.capacity),
  };
};

// isVocals — whether the slot is for vocals
const isVocals = ({ category }: SlotRow) =>
  category.name.toLowerCase() === "vocals";

// bySlotOrder — vocals first, then the other instruments by name
const bySlotOrder = (a: SlotRow, b: SlotRow) =>
  Number(isVocals(b)) - Number(isVocals(a)) ||
  a.category.name.localeCompare(b.category.name, "cs");

// toSetlistItem — setlist row to a setlist item
const toSetlistItem = (row: SetlistRow): SetlistItem => ({
  id: row.id,
  position: row.position,
  song: toSong(row.song),
  slots: row.slots.toSorted(bySlotOrder).map(toSetlistSlot),
});

// toSessionDetail — session row to everything the session page shows
export const toSessionDetail = (row: SessionDetailRow): SessionDetail => ({
  ...toSessionSummary(row),
  theme: row.theme,
  description: row.description,
  setlist: row.setlist
    .toSorted((a, b) => a.position - b.position)
    .map(toSetlistItem),
});

// ─── Session editor ───

// EditableSessionRow — a jam session as loaded for the editor
export type EditableSessionRow = SessionDetailRow;

// toSetlistEntry — setlist row to the editor's setlist entry
const toSetlistEntry = ({
  song,
  songKey,
  tempo,
  slots,
}: SetlistRow): SetlistEntry => ({
  ...toSong(song),
  songKey: songKey ?? undefined,
  bpm: tempo ?? undefined,
  slotCount: slots.length,
});

// toEditableSession — jam session row to the editor's model
export const toEditableSession = (
  row: EditableSessionRow
): EditableSession => ({
  id: row.id,
  state: row.status,
  title: row.title,
  theme: row.theme ?? "",
  description: row.description ?? "",
  startsAt: toClubLocal(row.startsAt),
  venue: row.venue,
  listenerCapacity: row.listenerCapacity,
  // Not stored: until slots are set per song (#92), the editor offers the
  // categories the setlist's slots already use as the slots of new songs.
  instrumentIds: [
    ...new Set(
      row.setlist.flatMap((item) => item.slots.map((s) => s.categoryId))
    ),
  ],
  setlist: row.setlist.map(toSetlistEntry),
});
