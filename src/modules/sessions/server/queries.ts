// Read queries of the sessions module.
import "server-only";
import { and, asc, desc, eq, gte, lt, ne, notInArray, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import type { YearMonth } from "@/lib/calendar";
import { canManageSessions } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { jamSession, setlistItem } from "@/server/db/schema";

import { selectInMonth, toPastSession, toUpcomingSession } from "../lib/list";
import {
  toEditableSession,
  toSessionDetail,
  toSessionSummary,
} from "../lib/rows";
import { markViewer } from "../lib/slots";
import type {
  EditableSession,
  PastSession,
  SessionDetail,
  SessionSummary,
  SetlistSongSession,
  UpcomingSession,
} from "../types";
import { hiddenDrafts, withSetlist } from "./shared";

export const getEditableSession = async (
  id: string
): Promise<EditableSession | undefined> => {
  const currentUser = await getCurrentUser();
  if (!canManageSessions(currentUser?.role)) {
    return undefined;
  }

  const row = await db.query.jamSession.findFirst({
    where: (session) => eq(session.id, id),
    with: withSetlist,
  });

  return row ? toEditableSession(row) : undefined;
};

// performerIdsSql — users signed up to play a setlist item, as a JSON array
const performerIdsSql = sql<string>`(select json_group_array(distinct ps.user_id) from performer_signup ps join slot s on s.id = ps.slot_id where s.setlist_item_id = ${setlistItem.id})`;

// getSetlistSongSessions — every song on the setlist of a session that isn't
// cancelled (cancelling clears the setlist anyway), drafts included, with its
// performers, for song agenda rules that must not depend on who asks. Filter
// with `isVisibleTo` before showing a session to the viewer.
export const getSetlistSongSessions = async (): Promise<
  SetlistSongSession[]
> => {
  const rows = await db
    .select({
      songId: setlistItem.songId,
      sessionId: jamSession.id,
      title: jamSession.title,
      startsAt: jamSession.startsAt,
      status: jamSession.status,
      performerIds: performerIdsSql,
    })
    .from(setlistItem)
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .where(ne(jamSession.status, "CANCELLED"));
  return rows.map(({ startsAt, performerIds, ...row }) => ({
    ...row,
    startsAt: startsAt.toISOString(),
    performerIds: JSON.parse(performerIds) as string[],
  }));
};

// getSessionDetail — session with its setlist and slots, the viewer marked
export const getSessionDetail = cache(
  async (id: string, viewer?: CurrentUser): Promise<SessionDetail | null> => {
    const row = await db.query.jamSession.findFirst({
      where: and(eq(jamSession.id, id), hiddenDrafts(viewer)),
      with: withSetlist,
    });
    if (!row) {
      return null;
    }
    // A cancelled session is kept only so a saved link still finds it, without
    // a setlist (cancelling deletes it; older rows may still have one).
    const detail = toSessionDetail(row);
    return markViewer(
      row.status === "CANCELLED" ? { ...detail, setlist: [] } : detail,
      viewer?.id
    );
  }
);

// getNextSession — the next published session, with its sign-up counts
export const getNextSession = async (
  now: Date
): Promise<UpcomingSession | null> => {
  const row = await db.query.jamSession.findFirst({
    where: and(
      gte(jamSession.startsAt, now),
      notInArray(jamSession.status, ["DRAFT", "CANCELLED"])
    ),
    orderBy: asc(jamSession.startsAt),
    with: withSetlist,
  });
  return row ? toUpcomingSession(toSessionDetail(row)) : null;
};

// PAST_SESSIONS_TAG — cache tag of the finished sessions
export const PAST_SESSIONS_TAG = "past-sessions";

// getPastSessions — the latest finished sessions with their setlists
export const getPastSessions = async (
  limit: number
): Promise<PastSession[]> => {
  "use cache";
  cacheLife("days");
  cacheTag(PAST_SESSIONS_TAG);

  const rows = await db.query.jamSession.findMany({
    where: eq(jamSession.status, "FINISHED"),
    orderBy: desc(jamSession.startsAt),
    limit,
    with: withSetlist,
  });

  return rows.map((row) => toPastSession(toSessionDetail(row)));
};

const DAY_MS = 24 * 60 * 60 * 1000;

// getSessionsInMonth — sessions the viewer may see that start in the month
export const getSessionsInMonth = async (
  month: YearMonth,
  viewer?: CurrentUser
): Promise<SessionSummary[]> => {
  const from = new Date(Date.UTC(month.year, month.month - 1, 1) - DAY_MS);
  const to = new Date(Date.UTC(month.year, month.month, 1) + DAY_MS);
  const rows = await db
    .select()
    .from(jamSession)
    .where(
      and(
        gte(jamSession.startsAt, from),
        lt(jamSession.startsAt, to),
        hiddenDrafts(viewer)
      )
    );
  return selectInMonth(rows.map(toSessionSummary), month);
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
  const rows = await db
    .select()
    .from(jamSession)
    .where(
      and(
        gte(jamSession.startsAt, now),
        ne(jamSession.status, "CANCELLED"),
        hiddenDrafts(viewer)
      )
    )
    .orderBy(asc(jamSession.startsAt))
    .limit(limit);
  return rows.map(toSessionSummary);
};
