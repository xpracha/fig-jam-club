// Pieces shared by the sessions module's server code.
import "server-only";
import { ne } from "drizzle-orm";

import { canSeeDrafts } from "@/modules/users/permissions";
import type { CurrentUser } from "@/modules/users/types";
import { jamSession } from "@/server/db/schema";

// hiddenDrafts — the condition that hides drafts from viewers who can't see them
export const hiddenDrafts = (viewer: CurrentUser | undefined) =>
  canSeeDrafts(viewer?.role) ? undefined : ne(jamSession.status, "DRAFT");

/** A rule broken by a save or a state change, shown to the manager as is. */
export class SessionChangeError extends Error {
  override name = "SessionChangeError";
}
