// Pieces shared by the sessions module's server code.
import "server-only";
import { ne } from "drizzle-orm";

import { canSeeDrafts } from "@/modules/users/permissions";
import type { CurrentUser } from "@/modules/users/types";
import type { db } from "@/server/db";
import { jamSession } from "@/server/db/schema";

// JamSessionRelations — the `with` option of a jam session query
type JamSessionRelations = NonNullable<
  Parameters<typeof db.query.jamSession.findFirst>[0]
>["with"];

// withSetlist — the relations a session detail loads
export const withSetlist = {
  setlist: {
    orderBy: (item, { asc: ascending }) => ascending(item.position),
    with: {
      song: true,
      slots: {
        with: { category: true, signups: { with: { user: true } } },
      },
    },
  },
} as const satisfies JamSessionRelations;

// hiddenDrafts — the condition that hides drafts from viewers who can't see them
export const hiddenDrafts = (viewer: CurrentUser | undefined) =>
  canSeeDrafts(viewer?.role) ? undefined : ne(jamSession.status, "DRAFT");

/** A rule broken by a save or a state change, shown to the manager as is. */
export class SessionChangeError extends Error {
  override name = "SessionChangeError";
}
