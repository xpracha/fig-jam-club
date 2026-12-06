// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
// Checks that the seed data follows the club's rules, so the demo never shows
// an impossible state.
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import {
  instrument,
  jamSession,
  listenerRegistration,
  memberInstrument,
  performerSignup,
  setlistItem,
  slot,
  song,
  songVote,
  user,
} from "@/server/db/schema";
import { createTestDb, resetTestDb } from "@/server/db/test-db";

const db = await createTestDb();

// Read-only tests: seed once.
beforeAll(async () => {
  await resetTestDb(db);
});

const signups = () =>
  db
    .select({
      userId: performerSignup.userId,
      status: performerSignup.status,
      slotId: slot.id,
      capacity: slot.capacity,
      itemId: setlistItem.id,
      instrumentActive: instrument.active,
      sessionStatus: jamSession.status,
      startsAt: jamSession.startsAt,
      userStatus: user.accountStatus,
      joinedAt: user.createdAt,
    })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(instrument, eq(instrument.id, slot.instrumentId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
    .innerJoin(user, eq(user.id, performerSignup.userId));

const countBy = <T>(rows: T[], key: (row: T) => string) => {
  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  }
  return counts;
};

describe("seed data follows the rules", () => {
  it("puts each person in one slot per song", async () => {
    const perSong = countBy(
      await signups(),
      ({ itemId, userId }) => `${itemId} ${userId}`
    );
    expect([...perSong].filter(([, count]) => count > 1)).toEqual([]);
  });

  it("fills slots up to capacity and queues only when full", async () => {
    const rows = await signups();
    const playing = countBy(
      rows.filter(({ status }) => status === "PLAYING"),
      ({ slotId }) => slotId
    );
    for (const row of rows) {
      const players = playing.get(row.slotId) ?? 0;
      expect(players, row.slotId).toBeLessThanOrEqual(row.capacity);
      if (row.status === "SUBSTITUTE") {
        expect(players, row.slotId).toBe(row.capacity);
      }
    }
  });

  it("lets only approved members who had joined sign up or listen", async () => {
    const listeners = await db
      .select({
        userStatus: user.accountStatus,
        joinedAt: user.createdAt,
        startsAt: jamSession.startsAt,
      })
      .from(listenerRegistration)
      .innerJoin(user, eq(user.id, listenerRegistration.userId))
      .innerJoin(jamSession, eq(jamSession.id, listenerRegistration.sessionId));

    for (const row of [...(await signups()), ...listeners]) {
      expect(row.userStatus).toBe("APPROVED");
      expect(row.joinedAt.getTime()).toBeLessThan(row.startsAt.getTime());
    }
  });

  it("keeps listeners within capacity and waitlists only full rooms", async () => {
    const sessions = await db.query.jamSession.findMany({
      with: { listeners: { columns: { status: true } } },
    });
    for (const session of sessions) {
      const attending = session.listeners.filter(
        ({ status }) => status === "ATTENDING"
      ).length;
      const waiting = session.listeners.length - attending;
      expect(attending, session.id).toBeLessThanOrEqual(
        session.listenerCapacity
      );
      if (waiting > 0) {
        expect(attending, session.id).toBe(session.listenerCapacity);
      }
    }
  });

  it("offers hidden instruments only on past setlists", async () => {
    for (const row of await signups()) {
      if (!row.instrumentActive) {
        expect(row.sessionStatus).toBe("FINISHED");
      }
    }
  });

  it("keeps removed instruments off every profile", async () => {
    const hidden = await db
      .select({ userId: memberInstrument.userId })
      .from(memberInstrument)
      .innerJoin(instrument, eq(instrument.id, memberInstrument.instrumentId))
      .where(eq(instrument.active, false));
    expect(hidden).toEqual([]);
  });

  it("dates songs after their author joined, and plays them after that", async () => {
    const songs = await db
      .select({
        id: song.id,
        createdAt: song.createdAt,
        joinedAt: user.createdAt,
      })
      .from(song)
      .innerJoin(user, eq(user.id, song.suggestedBy));
    for (const row of songs) {
      expect(row.createdAt.getTime(), row.id).toBeGreaterThan(
        row.joinedAt.getTime()
      );
    }

    const played = await db
      .select({
        id: song.id,
        createdAt: song.createdAt,
        startsAt: jamSession.startsAt,
      })
      .from(setlistItem)
      .innerJoin(song, eq(song.id, setlistItem.songId))
      .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId));
    for (const row of played) {
      expect(row.createdAt.getTime(), row.id).toBeLessThan(
        row.startsAt.getTime()
      );
    }
  });

  it("only has votes from accounts that were approved", async () => {
    const voters = await db
      .selectDistinct({ status: user.accountStatus })
      .from(songVote)
      .innerJoin(user, eq(user.id, songVote.userId));
    expect(
      voters.every(({ status }) => ["APPROVED", "BLOCKED"].includes(status))
    ).toBe(true);
  });
});
