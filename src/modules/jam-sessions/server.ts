import "server-only";
import { mockJamSessions } from "./mock-data";
import type { JamSessionDetail } from "./types";

// getJamSessionDetail — session with its setlist and slots, mocked until the db is chosen
export const getJamSessionDetail = async (
  id: number
): Promise<JamSessionDetail | null> => {
  await Promise.resolve();
  const session = mockJamSessions.find((candidate) => candidate.id === id);
  return session ? structuredClone(session) : null;
};
