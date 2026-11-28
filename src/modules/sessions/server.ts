import "server-only";
import { markViewer } from "./lib/slots";
import { MOCK_SESSION_DETAILS } from "./mock";
import type { SessionDetail } from "./types";

// getSessionDetail — session with its setlist and slots, mocked until the db is chosen
export const getSessionDetail = async (
  id: string,
  viewerId?: string
): Promise<SessionDetail | null> => {
  await Promise.resolve();
  const session = MOCK_SESSION_DETAILS.find((candidate) => candidate.id === id);
  return session ? markViewer(session, viewerId) : null;
};
