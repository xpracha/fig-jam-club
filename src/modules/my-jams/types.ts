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

/** An upcoming session with the member's sign-ups in it. */
export interface MyJam extends SessionSummary {
  signups: MySignup[];
}
