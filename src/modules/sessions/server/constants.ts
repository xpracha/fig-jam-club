// Constants of the sessions module's server code.
import type { db } from "@/server/db";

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

// PAST_SESSIONS_TAG — cache tag of the finished sessions
export const PAST_SESSIONS_TAG = "past-sessions";
