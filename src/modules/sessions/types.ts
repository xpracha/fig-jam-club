export interface SetlistSong {
  title: string;
  artist: string;
}

export interface SessionSummary {
  id: string;
  title: string;
  /** ISO date-time of the start. */
  startsAt: string;
  location: string;
}

export interface UpcomingSession extends SessionSummary {
  signupsOpen: boolean;
  songCount: number;
  freeSlotCount: number;
  musicianCount: number;
}

export interface PastSession extends SessionSummary {
  setlist: SetlistSong[];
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

// Performer — a member signed up for a slot
export interface Performer {
  id: string;
  name: string;
}

// Slot — one instrument on one setlist item, free when performer is null
export interface Slot {
  setlistItemId: number;
  instrument: Instrument;
  performer: Performer | null;
}

export type SlotState = "none" | "mine" | "other";

// SetlistItem — a song at a position in a session's setlist
export interface SetlistItem {
  id: number;
  position: number;
  song: Song;
  slots: Slot[];
}

// SessionDetail — everything the session detail page shows
export interface SessionDetail extends SessionSummary {
  theme: string | null;
  description: string | null;
  status: SessionState;
  setlist: SetlistItem[];
}
