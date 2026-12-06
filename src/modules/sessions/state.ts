// Session state machine (README → Jam sessions → Session states). Browser-safe.
import type { SessionState } from "./types";

export type SessionAction =
  | "publish"
  | "closeSignups"
  | "reopenSignups"
  | "finish"
  | "cancel";

const TRANSITIONS: Record<
  SessionAction,
  Partial<Record<SessionState, SessionState>>
> = {
  publish: { DRAFT: "SIGNUPS_OPEN" },
  closeSignups: { SIGNUPS_OPEN: "SIGNUPS_CLOSED" },
  reopenSignups: { SIGNUPS_CLOSED: "SIGNUPS_OPEN" },
  // Finishing straight from SIGNUPS_OPEN closes sign-ups too.
  finish: { SIGNUPS_OPEN: "FINISHED", SIGNUPS_CLOSED: "FINISHED" },
  cancel: {
    DRAFT: "CANCELLED",
    SIGNUPS_OPEN: "CANCELLED",
    SIGNUPS_CLOSED: "CANCELLED",
  },
};

/** Order the actions are offered in. */
const ACTIONS = Object.keys(TRANSITIONS) as SessionAction[];

/** State after `action`, or undefined when the action is not allowed. */
export const nextState = (
  state: SessionState,
  action: SessionAction
): SessionState | undefined => TRANSITIONS[action][state];

/** Actions allowed from `state`, in display order. */
export const availableActions = (state: SessionState): SessionAction[] =>
  ACTIONS.filter((action) => nextState(state, action) !== undefined);

/** Business rule 8: finished and cancelled sessions can't be edited. */
export const isEditable = (state: SessionState) =>
  state !== "FINISHED" && state !== "CANCELLED";

const pragueLocal = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Prague",
});

/** `now` as a datetime-local value in Europe/Prague time, e.g. "2026-11-25T19:00". */
export const toPragueLocal = (now: Date) =>
  pragueLocal.format(now).replace(" ", "T");

/** Business rule 9: a session can be finished only after its start time. */
export const hasStarted = (startsAt: string, now: Date) =>
  toPragueLocal(now) >= startsAt;

// Minutes Prague is ahead of UTC at an instant: 60 or 120. The wall-clock
// time there, read as if it were UTC, minus the instant itself.
const pragueOffsetMinutes = (instant: Date) =>
  Math.round(
    (new Date(`${toPragueLocal(instant)}:00Z`).getTime() - instant.getTime()) /
      60_000
  );

/**
 * A datetime-local value in Europe/Prague time as a UTC instant (NFR-7),
 * e.g. "2026-07-01T19:00" → 17:00 UTC. The inverse of `toPragueLocal`.
 */
export const fromPragueLocal = (local: string): Date => {
  const guess = new Date(`${local}:00Z`);
  const first = new Date(guess.getTime() - pragueOffsetMinutes(guess) * 60_000);
  // Near a summer-time switch the offset at the guess can differ from the
  // offset at the result; one more step settles it.
  return new Date(guess.getTime() - pragueOffsetMinutes(first) * 60_000);
};
