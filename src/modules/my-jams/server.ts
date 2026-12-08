// Queries for the My jams page (SIGN-6). Server-only: never import this from a client component.
import "server-only";
import { and, asc, eq, gte, notInArray, sql } from "drizzle-orm";

import { toSessionSummary } from "@/modules/sessions/lib/rows";
import { db } from "@/server/db";
import {
  instrumentCategory,
  jamSession,
  listenerRegistration,
  performerSignup,
  setlistItem,
  slot,
  song,
} from "@/server/db/schema";

import type { MyJam, MyListenerPlace, MySignup } from "./types";

// rankSql — 1-based place of the sign-up in its slot, in the same order as
// byQueueOrder (position, then created_at). The first `capacity` places play,
// the rest are substitutes; the status is not stored.
const rankSql = sql<number>`(select count(*) from performer_signup q where q.slot_id = ${performerSignup.slotId} and (q.position < ${performerSignup.position} or (q.position = ${performerSignup.position} and q.created_at < ${performerSignup.createdAt}))) + 1`;

// listenerRankSql — the same for a listener registration within its session:
// the first `listener_capacity` places attend, the rest wait (LIST-3).
const listenerRankSql = sql<number>`(select count(*) from listener_registration q where q.session_id = ${listenerRegistration.sessionId} and (q.position < ${listenerRegistration.position} or (q.position = ${listenerRegistration.position} and q.created_at < ${listenerRegistration.createdAt}))) + 1`;

// upcoming — sessions still to come that members can see. Drafts and
// cancelled sessions drop out: nobody can sign up for a draft, and cancelling
// signs everyone out.
const upcoming = (now: Date) =>
  and(
    gte(jamSession.startsAt, now),
    notInArray(jamSession.status, ["DRAFT", "CANCELLED"])
  );

// playedJams — sessions the user plays in or waits for, soonest first, with
// their sign-ups in setlist order
const playedJams = async (userId: string, now: Date): Promise<MyJam[]> => {
  const rows = await db
    .select({
      session: jamSession,
      signupId: performerSignup.id,
      rank: rankSql,
      capacity: slot.capacity,
      itemId: setlistItem.id,
      songTitle: song.title,
      artist: song.artist,
      coverUrl: song.coverUrl,
      instrument: instrumentCategory.name,
    })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(instrumentCategory, eq(instrumentCategory.id, slot.categoryId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .innerJoin(song, eq(song.id, setlistItem.songId))
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .where(and(eq(performerSignup.userId, userId), upcoming(now)))
    .orderBy(
      asc(jamSession.startsAt),
      asc(jamSession.id),
      asc(setlistItem.position),
      asc(instrumentCategory.name)
    );

  const jams = new Map<string, MyJam>();
  for (const row of rows) {
    const base = {
      id: row.signupId,
      itemId: row.itemId,
      songTitle: row.songTitle,
      artist: row.artist,
      coverUrl: row.coverUrl ?? undefined,
      instrument: row.instrument,
    };
    const rank = Number(row.rank);
    const signup: MySignup =
      rank <= row.capacity
        ? { ...base, status: "playing" }
        : {
            ...base,
            status: "substitute",
            queuePosition: rank - row.capacity,
          };
    const jam = jams.get(row.session.id);
    if (jam) {
      jam.signups.push(signup);
    } else {
      jams.set(row.session.id, {
        ...toSessionSummary(row.session),
        signups: [signup],
      });
    }
  }
  return [...jams.values()];
};

// listenedJams — sessions the user comes to listen to or waits to (LIST-1)
const listenedJams = async (userId: string, now: Date): Promise<MyJam[]> => {
  const rows = await db
    .select({ session: jamSession, rank: listenerRankSql })
    .from(listenerRegistration)
    .innerJoin(jamSession, eq(jamSession.id, listenerRegistration.sessionId))
    .where(and(eq(listenerRegistration.userId, userId), upcoming(now)));

  return rows.map((row) => {
    const rank = Number(row.rank);
    const capacity = row.session.listenerCapacity;
    const listener: MyListenerPlace =
      rank <= capacity
        ? { status: "attending" }
        : { status: "waitlisted", position: rank - capacity };
    return { ...toSessionSummary(row.session), signups: [], listener };
  });
};

// bySoonest — by start time, ties by id (as the queries order them)
const bySoonest = (a: MyJam, b: MyJam) =>
  Date.parse(a.startsAt) - Date.parse(b.startsAt) ||
  (a.id < b.id ? -1 : Number(a.id > b.id));

// listMyJams — upcoming sessions the user plays in, waits for or comes to
// listen to, soonest first. A member is a performer or a listener at a
// session (rule 6); should both turn up, they share one entry.
export const listMyJams = async (
  userId: string,
  now: Date
): Promise<MyJam[]> => {
  const [played, listened] = await Promise.all([
    playedJams(userId, now),
    listenedJams(userId, now),
  ]);
  const jams = new Map(played.map((jam) => [jam.id, jam]));
  for (const jam of listened) {
    const performing = jams.get(jam.id);
    jams.set(
      jam.id,
      performing ? { ...performing, listener: jam.listener } : jam
    );
  }
  return [...jams.values()].toSorted(bySoonest);
};
