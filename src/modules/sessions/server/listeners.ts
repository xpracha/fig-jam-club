// Listener registrations of members (LIST-1 … LIST-3).
import "server-only";
import { and, asc, eq, max } from "drizzle-orm";

import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import type { Tx } from "@/server/db/helpers";
import {
  jamSession,
  listenerRegistration,
  performerSignup,
  setlistItem,
  slot,
} from "@/server/db/schema";

import { toListenerPlaces } from "../lib/listeners";
import type {
  ListenerChange,
  ListenerPlaces,
  ListenerResult,
} from "../lib/listeners";
import { hiddenDrafts } from "./shared";

// performsIn — whether the user plays or waits in a slot of the session
export const performsIn = async (
  tx: Tx | typeof db,
  sessionId: string,
  userId: string
): Promise<boolean> => {
  const [row] = await tx
    .select({ userId: performerSignup.userId })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .where(
      and(
        eq(setlistItem.sessionId, sessionId),
        eq(performerSignup.userId, userId)
      )
    )
    .limit(1);
  return row !== undefined;
};

// listsAsListener — whether the user is registered to listen, waitlist included
export const listsAsListener = async (
  tx: Tx | typeof db,
  sessionId: string,
  userId: string
): Promise<boolean> => {
  const [row] = await tx
    .select({ userId: listenerRegistration.userId })
    .from(listenerRegistration)
    .where(
      and(
        eq(listenerRegistration.sessionId, sessionId),
        eq(listenerRegistration.userId, userId)
      )
    );
  return row !== undefined;
};

// getListenerPlaces — the session's listener counts and the viewer's spot
export const getListenerPlaces = async (
  sessionId: string,
  capacity: number,
  viewerId: string
): Promise<ListenerPlaces> => {
  const rows = await db
    .select({ userId: listenerRegistration.userId })
    .from(listenerRegistration)
    .where(eq(listenerRegistration.sessionId, sessionId))
    .orderBy(
      asc(listenerRegistration.position),
      asc(listenerRegistration.createdAt)
    );
  return toListenerPlaces(
    rows.map(({ userId }) => userId),
    capacity,
    viewerId,
    await performsIn(db, sessionId, viewerId)
  );
};

// joinListeners — registers the user at the end; past the capacity they wait
const joinListeners = async (
  tx: Tx,
  session: { id: string; listenerCapacity: number },
  userId: string
): Promise<ListenerResult> => {
  if (session.listenerCapacity === 0) {
    return { ok: false, reason: "noListeners" };
  }
  if (await listsAsListener(tx, session.id, userId)) {
    return { ok: false, reason: "alreadyIn" };
  }
  if (await performsIn(tx, session.id, userId)) {
    return { ok: false, reason: "performer" };
  }
  const [last] = await tx
    .select({ position: max(listenerRegistration.position) })
    .from(listenerRegistration)
    .where(eq(listenerRegistration.sessionId, session.id));
  await tx.insert(listenerRegistration).values({
    sessionId: session.id,
    userId,
    position: (last?.position ?? -1) + 1,
  });
  return { ok: true };
};

// leaveListeners — drops the registration; the first waiting moves up, since
// attending is derived from the order (LIST-3)
const leaveListeners = async (
  tx: Tx,
  sessionId: string,
  userId: string
): Promise<ListenerResult> => {
  const removed = await tx
    .delete(listenerRegistration)
    .where(
      and(
        eq(listenerRegistration.sessionId, sessionId),
        eq(listenerRegistration.userId, userId)
      )
    )
    .returning({ userId: listenerRegistration.userId });
  return removed.length > 0
    ? { ok: true }
    : { ok: false, reason: "notRegistered" };
};

// changeListener — registers the user to listen or takes them off (LIST-1 … LIST-3)
export const changeListener = async (
  { kind, sessionId }: { kind: ListenerChange; sessionId: string },
  user: CurrentUser
): Promise<ListenerResult> =>
  await db.transaction(async (tx): Promise<ListenerResult> => {
    const [session] = await tx
      .select({
        id: jamSession.id,
        status: jamSession.status,
        listenerCapacity: jamSession.listenerCapacity,
      })
      .from(jamSession)
      .where(and(eq(jamSession.id, sessionId), hiddenDrafts(user)));
    if (!session) {
      return { ok: false, reason: "notFound" };
    }
    if (session.status !== "SIGNUPS_OPEN") {
      return { ok: false, reason: "closed" };
    }
    return kind === "join"
      ? await joinListeners(tx, session, user.id)
      : await leaveListeners(tx, session.id, user.id);
  });
