import type { Slot, SlotPerson } from "@/components/slot/slot-state";

export interface SetlistSong {
  title: string;
  artist: string;
}

/** Session lifecycle, see "Session states" in the README. */
export type SessionState =
  | "DRAFT"
  | "SIGNUPS_OPEN"
  | "SIGNUPS_CLOSED"
  | "FINISHED"
  | "CANCELLED";

export interface SessionSummary {
  id: string;
  title: string;
  /** ISO date-time of the start. */
  startsAt: string;
  /** Full venue, e.g. "FI MUNI, Room A217". */
  venue: string;
  /** Compact venue for tight spaces, e.g. "A217". */
  venueShort: string;
  status: SessionState;
}

export interface UpcomingSession extends SessionSummary {
  songCount: number;
  freeSlotCount: number;
  musicianCount: number;
}

export interface PastSession extends SessionSummary {
  setlist: SetlistSong[];
}

export type { InstrumentCategory } from "@/modules/instruments/types";

/** A song that can be put on a setlist. */
export interface Song {
  id: string;
  title: string;
  artist: string;
  coverUrl?: string;
  /** Optional link for a song added manually (SONG-2). */
  link?: string;
  genre?: string;
  /** Its music catalog track, if it came from there. */
  externalId?: string;
}

/** A song from the songs agenda with its upvotes. */
export interface AgendaSong extends Song {
  votes: number;
}

/** One instrument slot of a song on the setlist being edited. */
export interface SetlistEntrySlot {
  categoryId: string;
  capacity: number;
  /** Players signed up as saved, the waitlist included; none when missing. */
  signedUp?: number;
}

/** One song on the setlist being edited. */
export interface SetlistEntry extends Song {
  songKey?: string;
  bpm?: number;
  slots: SetlistEntrySlot[];
}

/** Everything the session editor loads. */
export interface EditableSession {
  /** Null for a new session that isn't saved yet. */
  id: string | null;
  state: SessionState;
  title: string;
  theme: string;
  description: string;
  /** Local Europe/Prague time, `YYYY-MM-DDTHH:mm` (datetime-local value). */
  startsAt: string;
  venue: string;
  listenerCapacity: number;
  /** People registered to listen, the waitlist included (LIST-2, LIST-4). */
  listenerCount: number;
  setlist: SetlistEntry[];
}

/**
 * One song on one session's setlist, with just enough of the session to tell
 * the song's status in the song agenda (SONG-6, SONG-7).
 */
export interface SetlistSongSession {
  songId: string;
  sessionId: string;
  /** Session title. */
  title: string;
  /** ISO date-time of the session start. */
  startsAt: string;
  status: SessionState;
  /** Users signed up to play the song at this session. */
  performerIds: string[];
}

// SetlistSlot — one instrument on one setlist item, with its substitute queue
export interface SetlistSlot extends Slot {
  queue: SlotPerson[];
}

// SetlistItem — a song at a position in a session's setlist
export interface SetlistItem {
  id: string;
  position: number;
  song: Song;
  slots: SetlistSlot[];
}

// SessionDetail — everything the session detail page shows
export interface SessionDetail extends SessionSummary {
  theme: string | null;
  description: string | null;
  setlist: SetlistItem[];
}

// ManagedSession — one row of the sessions management table (#55)
export interface ManagedSession extends SessionSummary {
  /** Full name, or null when the manager deleted their account. */
  manager: string | null;
  songCount: number;
  filledPlaces: number;
  totalPlaces: number;
  listenerCount: number;
  listenerCapacity: number;
}

// ManagedSessionsPage — one page of the management table, with the total
export interface ManagedSessionsPage {
  sessions: ManagedSession[];
  total: number;
  page: number;
  pageCount: number;
}
