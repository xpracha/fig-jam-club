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

/** A club instrument a session can offer. */
export interface Instrument {
  id: string;
  name: string;
  /** Removed instruments stay `false` and can't be offered in new sessions. */
  active: boolean;
}

/** A song that can be put on a setlist. */
export interface Song {
  id: string;
  title: string;
  artist: string;
  coverUrl?: string;
  /** Optional link for a song added manually (SONG-2). */
  link?: string;
  genre?: string;
}

/** A song from the songs agenda with its upvotes. */
export interface AgendaSong extends Song {
  votes: number;
}

/** One song on the setlist being edited. */
export interface SetlistEntry extends Song {
  songKey?: string;
  bpm?: number;
  slotCount: number;
}

/** Everything the session editor loads. */
export interface EditableSession {
  id: string;
  state: SessionState;
  title: string;
  theme: string;
  description: string;
  /** Local Europe/Prague time, `YYYY-MM-DDTHH:mm` (datetime-local value). */
  startsAt: string;
  venue: string;
  listenerCapacity: number;
  instrumentIds: string[];
  setlist: SetlistEntry[];
}

/**
 * One song on one session's setlist, with just enough of the session to tell
 * the song's status in the song agenda (SONG-6, SONG-7).
 */
export interface SetlistSongSession {
  songId: number;
  sessionId: string;
  /** Session title. */
  title: string;
  /** ISO date-time of the session start. */
  startsAt: string;
  status: SessionState;
}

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

// SetlistSlot — one instrument on one setlist item, with its substitute queue
export interface SetlistSlot extends Slot {
  queue: SlotPerson[];
}

// SetlistItemSong — a song as shown in a session's setlist (number id like the songs module)
export interface SetlistItemSong extends SetlistSong {
  id: number;
}

// SetlistItem — a song at a position in a session's setlist
export interface SetlistItem {
  id: number;
  position: number;
  song: SetlistItemSong;
  slots: SetlistSlot[];
}

// SessionDetail — everything the session detail page shows
export interface SessionDetail extends SessionSummary {
  theme: string | null;
  description: string | null;
  setlist: SetlistItem[];
}
