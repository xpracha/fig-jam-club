// Session state machine (README → Jam sessions → Session states). Browser-safe.
import { fromZonedDateTime, toZonedDateTime } from "@/lib/calendar";
import { CLUB_TIME_ZONE } from "@/lib/constants";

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

/**
 * An instant as a datetime-local value in the club's time zone
 * (CLUB_TIME_ZONE), e.g. "2026-11-25T19:00".
 */
export const toClubLocal = (now: Date) => toZonedDateTime(now, CLUB_TIME_ZONE);

/** Business rule 9: a session can be finished only after its start time. */
export const hasStarted = (startsAt: string, now: Date) =>
  toClubLocal(now) >= startsAt;

/**
 * A datetime-local value in the club's time zone as a UTC instant (NFR-7),
 * e.g. "2026-07-01T19:00" → 17:00 UTC in Prague. The inverse of `toClubLocal`.
 */
export const fromClubLocal = (local: string): Date =>
  fromZonedDateTime(local, CLUB_TIME_ZONE);
