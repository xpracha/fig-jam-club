// Queries and business logic for the sessions module. Server-only: never import this from a client component.
import "server-only";
import { canManageSessions } from "../users/permissions";
import type { CurrentUser } from "../users/types";
import {
  MOCK_AGENDA,
  MOCK_EDITABLE_SESSIONS,
  MOCK_INSTRUMENTS,
} from "./editor-mock";
import { markViewer } from "./lib/slots";
import { MOCK_SESSION_DETAILS } from "./mock";
import type {
  AgendaSong,
  EditableSession,
  Instrument,
  SessionDetail,
} from "./types";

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

// getSessionDetail — session with its setlist and slots, mocked until the db is chosen
export const getSessionDetail = async (
  id: string,
  viewer?: CurrentUser
): Promise<SessionDetail | null> => {
  await Promise.resolve();
  const session = MOCK_SESSION_DETAILS.find((s) => s.id === id);
  if (!session) {
    return null;
  }

  const canSeeDraft = viewer !== undefined && canManageSessions(viewer.role);
  if (session.status === "DRAFT" && !canSeeDraft) {
    return null;
  }

  return markViewer(session, viewer?.id);
};
