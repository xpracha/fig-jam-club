export type JamSessionStatus =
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
export interface Song {
  id: number;
  title: string;
  artist: string;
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

// JamSessionDetail — everything the session detail page shows
export interface JamSessionDetail {
  id: number;
  title: string;
  theme: string | null;
  description: string | null;
  startsAt: Date;
  venue: string;
  status: JamSessionStatus;
  setlist: SetlistItem[];
}
