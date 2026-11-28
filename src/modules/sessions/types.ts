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

export type SessionStatus =
  | "DRAFT"
  | "SIGNUPS_OPEN"
  | "SIGNUPS_CLOSED"
  | "FINISHED"
  | "CANCELLED";

// Instrument — an instrument offered in a jam session
export interface Instrument {
  id: number;
  name: string;
}

// Performer — a member signed up for a slot
export interface Performer {
  id: string;
  name: string;
}

// Song — a song as shown in a setlist
export interface Song extends SetlistSong {
  id: number;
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
  status: SessionStatus;
  setlist: SetlistItem[];
}
