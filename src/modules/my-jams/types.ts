import type { SessionSummary } from "@/modules/sessions/types";

interface SignupBase {
  id: string;
  /** Setlist item of the song; with `instrument` it names the slot. */
  itemId: string;
  songTitle: string;
  artist: string;
  coverUrl?: string;
  instrument: string;
}

/** One song × instrument the member signed up for. */
export type MySignup =
  | (SignupBase & { status: "playing" })
  /** Waiting as a substitute; `queuePosition` 1 = next in line. */
  | (SignupBase & { status: "substitute"; queuePosition: number });

/** The member's listener place: attending, or waiting at a position (1 = next). */
export type MyListenerPlace =
  | { status: "attending" }
  | { status: "waitlisted"; position: number };

/**
 * An upcoming session with the member's sign-ups in it, or their listener
 * place: a member plays or listens at a session, never both (rule 6).
 */
export interface MyJam extends SessionSummary {
  signups: MySignup[];
  listener?: MyListenerPlace;
}
