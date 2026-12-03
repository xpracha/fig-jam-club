// Queries and business logic for the sessions module. Server-only: never import this from a client component.
import "server-only";
import type { YearMonth } from "@/lib/calendar";
import type { CurrentUser } from "@/modules/users/types";

import {
  MOCK_AGENDA,
  MOCK_EDITABLE_SESSIONS,
  MOCK_INSTRUMENTS,
} from "./editor-mock";
import {
  isVisibleTo,
  selectInMonth,
  selectUpcoming,
  toSummary,
} from "./lib/list";
import { markViewer } from "./lib/slots";
import { MOCK_SESSIONS } from "./mock";
import type {
  AgendaSong,
  EditableSession,
  Instrument,
  SessionDetail,
  SessionSummary,
  SetlistSongSession,
} from "./types";

const visibleSessions = (viewer: CurrentUser | undefined) =>
  MOCK_SESSIONS.filter((session) => isVisibleTo(session, viewer?.role));

// getSetlistSongSessions — every song on the setlist of a session that isn't
// cancelled, drafts included, for song agenda rules that must not depend on
// who asks. Filter with `isVisibleTo` before showing a session to the viewer.
// Not implemented yet as SQL:
//   SELECT si.song_id, s.id, s.title, s.starts_at, s.status
//   FROM setlist_item si JOIN session s ON s.id = si.session_id
//   WHERE s.status <> 'CANCELLED'
export const getSetlistSongSessions = async (): Promise<
  SetlistSongSession[]
> => {
  await Promise.resolve();
  return MOCK_SESSIONS.filter(({ status }) => status !== "CANCELLED").flatMap(
    ({ id, title, startsAt, status, setlist }) =>
      setlist.map(({ song }) => ({
        songId: song.id,
        sessionId: id,
        title,
        startsAt,
        status,
      }))
  );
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

// Not implemented yet: these read mocked data; later they query `db` from
// "@/server/db" (sessions with their setlist, instruments, song votes).

/** Ids of all sessions that can be opened in the editor. */
export const getEditableSessionIds = async (): Promise<string[]> => {
  await Promise.resolve();
  return MOCK_EDITABLE_SESSIONS.map((s) => s.id);
};

export const getEditableSession = async (
  id: string
): Promise<EditableSession | undefined> => {
  await Promise.resolve();
  return MOCK_EDITABLE_SESSIONS.find((s) => s.id === id);
};

/** Instruments that can be offered in a session (business rule 7). */
export const getActiveInstruments = async (): Promise<Instrument[]> => {
  await Promise.resolve();
  return MOCK_INSTRUMENTS.filter((i) => i.active);
};

/** Songs agenda, most-voted first. */
export const getSongAgenda = async (): Promise<AgendaSong[]> => {
  await Promise.resolve();
  return MOCK_AGENDA.toSorted((a, b) => b.votes - a.votes);
};
