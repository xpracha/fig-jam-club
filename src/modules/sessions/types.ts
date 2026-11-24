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
