// Queries and business logic for the sessions module. Server-only: never import this from a client component.
import "server-only";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  lt,
  ne,
  notInArray,
  sql,
} from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import type { SlotPerson } from "@/components/slot/slot-state";
import type { YearMonth } from "@/lib/calendar";
import { toVotedSong } from "@/modules/songs/lib/rows";
import { canManageSessions, canSeeDrafts } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { jamSession, performerSignup, setlistItem } from "@/server/db/schema";

import { selectInMonth, toPastSession, toUpcomingSession } from "./lib/list";
import {
  toEditableSession,
  toSessionDetail,
  toSessionSummary,
} from "./lib/rows";
import type { SlotRow } from "./lib/rows";
import { joinQueue, leaveQueue, signOut, signUp } from "./lib/sign-ups";
import type { SignUpResult } from "./lib/sign-ups";
import { markViewer } from "./lib/slots";
import type { SlotChange, SlotChangeInput } from "./schemas";
import type {
  AgendaSong,
  EditableSession,
  PastSession,
  SessionDetail,
  SessionSummary,
  SetlistSlot,
  SetlistSongSession,
  UpcomingSession,
} from "./types";

// JamSessionRelations — the `with` option of a jam session query
type JamSessionRelations = NonNullable<
  Parameters<typeof db.query.jamSession.findFirst>[0]
>["with"];

// withSetlist — the relations a session detail loads
const withSetlist = {
  setlist: {
    orderBy: (item, { asc: ascending }) => ascending(item.position),
    with: {
      song: true,
      slots: {
        orderBy: () => sql`rowid`,
        with: { instrument: true, signups: { with: { user: true } } },
      },
    },
  },
} as const satisfies JamSessionRelations;

export const getEditableSession = async (
  id: string
): Promise<EditableSession | undefined> => {
  const currentUser = await getCurrentUser();
  if (!canManageSessions(currentUser?.role)) {
    return undefined;
  }

  const row = await db.query.jamSession.findFirst({
    where: (session) => eq(session.id, id),
    with: { instruments: true, ...withSetlist },
  });

  return row ? toEditableSession(row) : undefined;
};

/** Songs agenda, most-voted first. */
export const getSongAgenda = async (): Promise<AgendaSong[]> => {
  const rows = await db.query.song.findMany({ with: { votes: true } });
  return rows.map(toVotedSong).toSorted((a, b) => b.votes - a.votes);
};

// hiddenDrafts — the condition that hides drafts from viewers who can't see them
const hiddenDrafts = (viewer: CurrentUser | undefined) =>
  canSeeDrafts(viewer?.role) ? undefined : ne(jamSession.status, "DRAFT");

// getSetlistSongSessions — every song on the setlist of a session that isn't
// cancelled, drafts included, for song agenda rules that must not depend on
// who asks. Filter with `isVisibleTo` before showing a session to the viewer.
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
    })
    .from(setlistItem)
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .where(ne(jamSession.status, "CANCELLED"));
  return rows.map(({ startsAt, ...row }) => ({
    ...row,
    startsAt: startsAt.toISOString(),
  }));
};

// getSessionDetail — session with its setlist and slots, the viewer marked
export const getSessionDetail = cache(
  async (id: string, viewer?: CurrentUser): Promise<SessionDetail | null> => {
    const row = await db.query.jamSession.findFirst({
      where: and(eq(jamSession.id, id), hiddenDrafts(viewer)),
      with: withSetlist,
    });
    return row ? markViewer(toSessionDetail(row), viewer?.id) : null;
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

// Transaction — a database transaction
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// toSlotPerson — the user as shown in a slot
const toSlotPerson = (user: CurrentUser): SlotPerson => {
  const [name = user.name, ...rest] = user.name.split(" ");
  return { id: user.id, name, surname: rest.join(" ") };
};

// saveSlot — stores a slot's players and queue as its sign-ups
const saveSlot = async (
  tx: Transaction,
  row: SlotRow,
  { players, queue }: SetlistSlot
) => {
  const signups = [
    ...players.map(({ id }, position) => ({
      userId: id,
      status: "PLAYING" as const,
      position,
    })),
    ...queue.map(({ id }, position) => ({
      userId: id,
      status: "SUBSTITUTE" as const,
      position,
    })),
  ];

  const kept = new Set(signups.map(({ userId }) => userId));
  const gone = row.signups
    .filter(({ userId }) => !kept.has(userId))
    .map(({ id }) => id);

  if (gone.length > 0) {
    await tx.delete(performerSignup).where(inArray(performerSignup.id, gone));
  }
  if (signups.length > 0) {
    await tx
      .insert(performerSignup)
      .values(signups.map((signup) => ({ ...signup, slotId: row.id })))
      .onConflictDoUpdate({
        target: [performerSignup.slotId, performerSignup.userId],
        set: {
          status: sql`excluded.status`,
          position: sql`excluded.position`,
        },
      });
  }
};

// changeSlotSignUp — signs the user up or out of a slot, or in or out of its queue (SIGN-1…3)
export const changeSlotSignUp = async (
  { kind, sessionId, ...ref }: SlotChangeInput,
  user: CurrentUser
): Promise<SignUpResult> =>
  await db.transaction(async (tx): Promise<SignUpResult> => {
    const row = await tx.query.jamSession.findFirst({
      where: and(eq(jamSession.id, sessionId), hiddenDrafts(user)),
      with: withSetlist,
    });
    if (!row) {
      return { ok: false, reason: "notFound" };
    }

    const session = toSessionDetail(row);
    const changes: Record<SlotChange, () => SignUpResult> = {
      signUp: () => signUp(session, ref, toSlotPerson(user)),
      signOut: () => signOut(session, ref, user.id),
      joinQueue: () => joinQueue(session, ref, toSlotPerson(user)),
      leaveQueue: () => leaveQueue(session, ref, user.id),
    };
    const result = changes[kind]();

    const slotRow = row.setlist
      .find((item) => item.id === ref.itemId)
      ?.slots.find((slot) => slot.instrument.name === ref.instrument);
    const slot = session.setlist
      .find((item) => item.id === ref.itemId)
      ?.slots.find((candidate) => candidate.instrument === ref.instrument);
    if (result.ok && slotRow && slot) {
      await saveSlot(tx, slotRow, slot);
    }
    return result;
  });
