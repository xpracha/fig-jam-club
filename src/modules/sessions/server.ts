import "server-only";
import type { YearMonth } from "@/lib/calendar";
import type { CurrentUser } from "@/modules/users/types";

import {
  isVisibleTo,
  selectInMonth,
  selectUpcoming,
  toSummary,
} from "./lib/list";
import { markViewer } from "./lib/slots";
import { MOCK_SESSIONS } from "./mock";
import type { SessionDetail, SessionSummary } from "./types";

const visibleSessions = (viewer: CurrentUser | undefined) =>
  MOCK_SESSIONS.filter((session) => isVisibleTo(session, viewer?.role));

// getVisibleSessions — every session the viewer may see, with setlists (song agenda status)
export const getVisibleSessions = async (
  viewer?: CurrentUser
): Promise<SessionDetail[]> => {
  await Promise.resolve();
  return visibleSessions(viewer);
};

// getSessionDetail — session with its setlist and slots, mocked until the db is chosen
export const getSessionDetail = async (
  id: string,
  viewer?: CurrentUser
): Promise<SessionDetail | null> => {
  await Promise.resolve();
  const session = visibleSessions(viewer).find(
    (candidate) => candidate.id === id
  );
  return session ? markViewer(session, viewer?.id) : null;
};

// getSessionsInMonth — sessions the viewer may see that start in the month
export const getSessionsInMonth = async (
  month: YearMonth,
  viewer?: CurrentUser
): Promise<SessionSummary[]> => {
  await Promise.resolve();
  return selectInMonth(visibleSessions(viewer), month).map(toSummary);
};

// getUpcomingSessions — the next sessions the viewer may see
export const getUpcomingSessions = async ({
  now,
  limit,
  viewer,
}: {
  now: Date;
  limit: number;
  viewer?: CurrentUser;
}): Promise<SessionSummary[]> => {
  await Promise.resolve();
  return selectUpcoming(visibleSessions(viewer), now, limit).map(toSummary);
};
