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
