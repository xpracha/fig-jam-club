// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
// Checks that the seed data follows the club's rules, so the demo never shows
// an impossible state.
import { eq, notInArray } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { byQueueOrder } from "@/modules/sessions/lib/rows";
import {
  instrumentCategory,
  jamSession,
  listenerRegistration,
  memberInstrument,
  performerSignup,
  setlistItem,
  slot,
  song,
  songSuggestion,
  songVote,
  user,
} from "@/server/db/schema";
import { SEED_SESSIONS } from "@/server/db/seed";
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
      position: performerSignup.position,
      createdAt: performerSignup.createdAt,
      slotId: slot.id,
      capacity: slot.capacity,
      itemId: setlistItem.id,
      instrumentActive: instrumentCategory.active,
      sessionStatus: jamSession.status,
      startsAt: jamSession.startsAt,
      userStatus: user.accountStatus,
      joinedAt: user.createdAt,
    })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(instrumentCategory, eq(instrumentCategory.id, slot.categoryId))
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

  // Who plays and who waits is derived from the order and the capacity, so a
  // seeded player over the capacity would silently turn into a substitute.
  it("seeds players within capacity and queues only for full slots", () => {
    for (const session of SEED_SESSIONS) {
      for (const item of session.setlist ?? []) {
        for (const [categoryId, seeded] of Object.entries(item.lineup ?? {})) {
          const where = `${session.id} ${item.song} ${categoryId}`;
          const slotData = Array.isArray(seeded) ? { players: seeded } : seeded;
          const players = slotData.players?.length ?? 0;
          const capacity = slotData.capacity ?? Math.max(1, players);
          expect(players, where).toBeLessThanOrEqual(capacity);
          if ((slotData.queue?.length ?? 0) > 0) {
            expect(players, where).toBe(capacity);
          }
        }
      }
    }
  });

  it("seeds listeners within capacity and waitlists only full rooms", () => {
    for (const session of SEED_SESSIONS) {
      const { attending = [], waitlisted = [] } = session.listeners ?? {};
      const capacity = session.listenerCapacity ?? 40;
      expect(attending.length, session.id).toBeLessThanOrEqual(capacity);
      if (waitlisted.length > 0) {
        expect(attending.length, session.id).toBe(capacity);
      }
    }
  });

  it("keeps one queue order per slot, without ties", async () => {
    const rows = await signups();
    const perPlace = countBy(
      rows,
      ({ slotId, position }) => `${slotId} ${position}`
    );
    expect([...perPlace].filter(([, count]) => count > 1)).toEqual([]);
    // Whoever is ahead in the queue signed up earlier.
    const bySlot = Map.groupBy(rows, ({ slotId }) => slotId);
    for (const [slotId, slotRows] of bySlot) {
      const ordered = slotRows.toSorted(byQueueOrder);
      expect(ordered, slotId).toEqual(
        slotRows.toSorted(
          (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
        )
      );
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

  it("keeps one listener order per session, without ties", async () => {
    const rows = await db
      .select({
        sessionId: listenerRegistration.sessionId,
        position: listenerRegistration.position,
      })
      .from(listenerRegistration);
    const perPlace = countBy(
      rows,
      ({ sessionId, position }) => `${sessionId} ${position}`
    );
    expect([...perPlace].filter(([, count]) => count > 1)).toEqual([]);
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
      .innerJoin(
        instrumentCategory,
        eq(instrumentCategory.id, memberInstrument.categoryId)
      )
      .where(eq(instrumentCategory.active, false));
    expect(hidden).toEqual([]);
  });

  it("dates songs after their author joined, and plays them after that", async () => {
    const suggestions = await db
      .select({
        id: songSuggestion.id,
        suggestedAt: songSuggestion.suggestedAt,
        joinedAt: user.createdAt,
      })
      .from(songSuggestion)
      .innerJoin(user, eq(user.id, songSuggestion.suggestedBy));
    for (const row of suggestions) {
      expect(row.suggestedAt.getTime(), row.id).toBeGreaterThan(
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

  // Publishing removed them (SONG-6); a played song may be suggested again
  // after the session (SONG-7).
  it("suggests songs of published setlists only again after they were played", async () => {
    const rows = await db
      .select({
        id: songSuggestion.id,
        suggestedAt: songSuggestion.suggestedAt,
        startsAt: jamSession.startsAt,
      })
      .from(songSuggestion)
      .innerJoin(setlistItem, eq(setlistItem.songId, songSuggestion.songId))
      .innerJoin(jamSession, eq(jamSession.id, setlistItem.sessionId))
      .where(notInArray(jamSession.status, ["DRAFT", "CANCELLED"] as const));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.suggestedAt.getTime(), row.id).toBeGreaterThan(
        row.startsAt.getTime()
      );
    }
  });

  it("only has votes from accounts that were approved", async () => {
    const voters = await db
      .selectDistinct({ status: user.accountStatus })
      .from(songVote)
      .innerJoin(user, eq(user.id, songVote.userId));
    expect(voters.every(({ status }) => status === "APPROVED")).toBe(true);
  });
});
