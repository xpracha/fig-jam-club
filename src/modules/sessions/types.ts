import type { Slot, SlotPerson } from "@/components/slot/slot-state";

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

// Song — a song as shown in a setlist
export interface Song extends SetlistSong {
  id: number;
}

// SetlistSlot — one instrument on one setlist item, with its substitute queue
export interface SetlistSlot extends Slot {
  queue: SlotPerson[];
}

// SetlistItem — a song at a position in a session's setlist
export interface SetlistItem {
  id: number;
  position: number;
  song: Song;
  slots: SetlistSlot[];
}

// SessionDetail — everything the session detail page shows
export interface SessionDetail extends SessionSummary {
  theme: string | null;
  description: string | null;
  status: SessionStatus;
  setlist: SetlistItem[];
}
