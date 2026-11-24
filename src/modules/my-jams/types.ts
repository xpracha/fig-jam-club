import type { SessionSummary } from "@/modules/sessions/types";

/** One song × instrument the member signed up for. */
export interface MySignup {
  id: string;
  songTitle: string;
  artist: string;
  coverUrl?: string;
  instrument: string;
  /** Set when the member waits as a substitute (1 = next in line). */
  queuePosition?: number;
}

/** An upcoming session with the member's sign-ups in it. */
export interface MyJam extends SessionSummary {
  signups: MySignup[];
}
