// Pieces shared by the sessions module's server code.
import "server-only";
import { eq, ne, or } from "drizzle-orm";

import {
  canManageSessions,
  canSeeAllSessions,
} from "@/modules/users/permissions";
import type { CurrentUser } from "@/modules/users/types";
import { jamSession } from "@/server/db/schema";

// hiddenDrafts — the condition that hides drafts from viewers who can't see
// them: a draft shows only to its manager and to admins (section 4, JAM-11)
export const hiddenDrafts = (viewer: CurrentUser | undefined) => {
  const published = ne(jamSession.status, "DRAFT");
  if (!viewer || canSeeAllSessions(viewer.role)) {
    return viewer ? undefined : published;
  }
  return canManageSessions(viewer.role)
    ? or(published, eq(jamSession.managerId, viewer.id))
    : published;
};

/** A rule broken by a save or a state change, shown to the manager as is. */
export class SessionChangeError extends Error {
  override name = "SessionChangeError";
}
