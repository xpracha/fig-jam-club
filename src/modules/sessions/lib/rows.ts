import type {
  instrument,
  jamSession,
  performerSignup,
  sessionInstrument,
  setlistItem,
  slot,
  song,
  songVote,
  user,
} from "@/server/db/schema";

import { toPragueLocal } from "../state";
import type {
  AgendaSong,
  EditableSession,
  SessionDetail,
  SessionSummary,
  SetlistEntry,
  SetlistItem,
  SetlistSlot,
  Song,
} from "../types";

// ─── Songs ───

// SongRow — a song as stored
export type SongRow = typeof song.$inferSelect;

// AgendaSongRow — a song with its votes
export type AgendaSongRow = SongRow & {
  votes: (typeof songVote.$inferSelect)[];
};

// toSong — song row to the app's song
export const toSong = (row: SongRow): Song => ({
  id: row.id,
  title: row.title,
  artist: row.artist,
  coverUrl: row.coverUrl ?? undefined,
  link: row.link ?? undefined,
  genre: row.genre ?? undefined,
});

// toAgendaSong — song row to an agenda song with its vote count
export const toAgendaSong = (row: AgendaSongRow): AgendaSong => ({
  ...toSong(row),
  votes: row.votes.length,
});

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

// toSetlistItem — setlist row to a setlist item
const toSetlistItem = (row: SetlistRow): SetlistItem => ({
  id: row.id,
  position: row.position,
  song: toSong(row.song),
  slots: row.slots.map(toSetlistSlot),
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

// EditableSetlistRow — a setlist item with its song and slots
export type EditableSetlistRow = typeof setlistItem.$inferSelect & {
  song: SongRow;
  slots: (typeof slot.$inferSelect)[];
};

// EditableSessionRow — a jam session as loaded for the editor
export type EditableSessionRow = SessionRow & {
  instruments: (typeof sessionInstrument.$inferSelect)[];
  setlist: EditableSetlistRow[];
};

// toSetlistEntry — setlist row to the editor's setlist entry
const toSetlistEntry = ({
  song,
  songKey,
  tempo,
  slots,
}: EditableSetlistRow): SetlistEntry => ({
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
