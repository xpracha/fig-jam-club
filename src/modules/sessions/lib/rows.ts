import { toSong } from "@/modules/songs/lib/rows";
import type { SongRow } from "@/modules/songs/lib/rows";
import type {
  instrument,
  jamSession,
  performerSignup,
  sessionInstrument,
  setlistItem,
  slot,
  user,
} from "@/server/db/schema";

import { toPragueLocal } from "../state";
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

// SlotRow — a slot with its instrument and sign-ups
export type SlotRow = typeof slot.$inferSelect & {
  instrument: typeof instrument.$inferSelect;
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

// peopleWith — people with a sign-up status, in queue order
const peopleWith = (signups: SignupRow[], status: SignupRow["status"]) =>
  signups
    .filter((signup) => signup.status === status)
    .toSorted((a, b) => a.position - b.position)
    .map(({ user: person }) => ({
      id: person.id,
      name: person.name,
      surname: person.surname,
    }));

// toSetlistSlot — slot row to a slot with its players and queue
const toSetlistSlot = (row: SlotRow): SetlistSlot => ({
  instrument: row.instrument.name,
  capacity: row.capacity,
  players: peopleWith(row.signups, "PLAYING"),
  queue: peopleWith(row.signups, "SUBSTITUTE"),
});

// isVocals — whether the slot is for vocals
const isVocals = ({ instrument }: SlotRow) =>
  instrument.name.toLowerCase() === "vocals";

// bySlotOrder — vocals first, then the other instruments by name
const bySlotOrder = (a: SlotRow, b: SlotRow) =>
  Number(isVocals(b)) - Number(isVocals(a)) ||
  a.instrument.name.localeCompare(b.instrument.name, "cs");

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
export type EditableSessionRow = SessionDetailRow & {
  instruments: (typeof sessionInstrument.$inferSelect)[];
};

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
  startsAt: toPragueLocal(row.startsAt),
  venue: row.venue,
  listenerCapacity: row.listenerCapacity,
  instrumentIds: row.instruments.map((i) => i.instrumentId),
  setlist: row.setlist.map(toSetlistEntry),
});
