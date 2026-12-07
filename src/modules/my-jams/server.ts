// Queries for the My jams page (SIGN-6). Server-only: never import this from a client component.
import "server-only";
import { and, asc, eq, gte, notInArray, sql } from "drizzle-orm";

import { toSessionSummary } from "@/modules/sessions/lib/rows";
import { db } from "@/server/db";
import {
  instrument,
  jamSession,
  performerSignup,
  setlistItem,
  slot,
  song,
} from "@/server/db/schema";

import type { MyJam, MySignup } from "./types";

// queuePositionSql — 1 for the next substitute in line, counted within the slot
const queuePositionSql = sql<number>`(select count(*) from performer_signup q where q.slot_id = ${performerSignup.slotId} and q.status = 'SUBSTITUTE' and q.position < ${performerSignup.position}) + 1`;

// listMyJams — upcoming sessions the user plays in or waits for, soonest
// first, with their sign-ups in setlist order. Drafts and cancelled sessions
// drop out: nobody can sign up for a draft, and cancelling signs everyone out.
export const listMyJams = async (
  userId: string,
  now: Date
): Promise<MyJam[]> => {
  const rows = await db
    .select({
      session: jamSession,
      signupId: performerSignup.id,
      status: performerSignup.status,
      queuePosition: queuePositionSql,
      itemId: setlistItem.id,
      songTitle: song.title,
      artist: song.artist,
      coverUrl: song.coverUrl,
      instrument: instrument.name,
    })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(instrument, eq(instrument.id, slot.instrumentId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .innerJoin(song, eq(song.id, setlistItem.songId))
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .where(
      and(
        eq(performerSignup.userId, userId),
        gte(jamSession.startsAt, now),
        notInArray(jamSession.status, ["DRAFT", "CANCELLED"])
      )
    )
    .orderBy(
      asc(jamSession.startsAt),
      asc(jamSession.id),
      asc(setlistItem.position),
      asc(instrument.name)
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
    const signup: MySignup =
      row.status === "PLAYING"
        ? { ...base, status: "playing" }
        : {
            ...base,
            status: "substitute",
            queuePosition: Number(row.queuePosition),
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
