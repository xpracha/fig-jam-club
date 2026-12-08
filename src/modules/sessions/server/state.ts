// Session state changes: publish, sign-ups, finish and cancel (section 4).
import "server-only";
import { eq } from "drizzle-orm";
import { after } from "next/server";

import { db } from "@/server/db";
import type { Tx } from "@/server/db/helpers";
import {
  jamSession,
  listenerRegistration,
  performerSignup,
  setlistItem,
  slot,
  user as userTable,
} from "@/server/db/schema";
import { sendEmails } from "@/server/email";

import { cancelledSessionEmails } from "../lib/notifications";
import type { Recipient } from "../lib/notifications";
import { hasStarted, nextState, toClubLocal } from "../state";
import type { SessionAction } from "../state";
import type { SessionState } from "../types";
import { removeSetlistSuggestions } from "./save-session";
import { SessionChangeError } from "./shared";

// sessionPeople — everyone with a place in the session: performers, substitutes and listeners
const sessionPeople = async (
  tx: Tx,
  sessionId: string
): Promise<Recipient[]> => {
  const performers = await tx
    .select({
      userId: userTable.id,
      email: userTable.email,
      name: userTable.name,
    })
    .from(performerSignup)
    .innerJoin(slot, eq(slot.id, performerSignup.slotId))
    .innerJoin(setlistItem, eq(setlistItem.id, slot.setlistItemId))
    .innerJoin(userTable, eq(userTable.id, performerSignup.userId))
    .where(eq(setlistItem.sessionId, sessionId));
  const listeners = await tx
    .select({
      userId: userTable.id,
      email: userTable.email,
      name: userTable.name,
    })
    .from(listenerRegistration)
    .innerJoin(userTable, eq(userTable.id, listenerRegistration.userId))
    .where(eq(listenerRegistration.sessionId, sessionId));
  return [...performers, ...listeners];
};

// cancelSession — a draft is deleted for good; a published session becomes
// CANCELLED without a setlist, everyone is signed out of it and emailed (JAM-9)
const cancelSession = async (
  tx: Tx,
  session: { id: string; title: string; startsAt: Date; status: string }
) => {
  if (session.status === "DRAFT") {
    // Its instruments, setlist and slots go with it (ON DELETE CASCADE).
    await tx.delete(jamSession).where(eq(jamSession.id, session.id));
    return [];
  }
  // Who to tell first: the setlist and its sign-ups are deleted next.
  const people = await sessionPeople(tx, session.id);
  // A cancelled session has no setlist; its slots and performers' sign-ups
  // go with the items (ON DELETE CASCADE).
  await tx.delete(setlistItem).where(eq(setlistItem.sessionId, session.id));
  await tx
    .delete(listenerRegistration)
    .where(eq(listenerRegistration.sessionId, session.id));
  await tx
    .update(jamSession)
    .set({ status: "CANCELLED" })
    .where(eq(jamSession.id, session.id));
  return cancelledSessionEmails(session, people);
};

// changeSessionState — publish, close or reopen sign-ups, finish or cancel
// (section 4 of the requirements); returns the new state, or null when a
// draft was deleted. Publishing removes the suggestions of the setlist's
// songs in the same transaction (SONG-6, NFR-3).
export const changeSessionState = async (
  id: string,
  action: SessionAction,
  now: Date
): Promise<SessionState | null> => {
  const { next, emails } = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(jamSession)
      .where(eq(jamSession.id, id));
    if (!session) {
      throw new SessionChangeError("Session not found");
    }
    const state = nextState(session.status, action);
    if (!state) {
      throw new SessionChangeError(
        "This change isn't possible in the session's state"
      );
    }
    if (
      action === "finish" &&
      !hasStarted(toClubLocal(session.startsAt), now)
    ) {
      throw new SessionChangeError(
        "A session can be finished only after it starts"
      );
    }
    if (action === "cancel") {
      const cancelled = await cancelSession(tx, session);
      return {
        next: session.status === "DRAFT" ? null : state,
        emails: cancelled,
      };
    }
    await tx
      .update(jamSession)
      .set({ status: state })
      .where(eq(jamSession.id, id));
    if (action === "publish") {
      await removeSetlistSuggestions(tx, id);
    }
    return { next: state, emails: [] };
  });
  // After the response, so the manager doesn't wait for every email.
  after(() => sendEmails(emails));
  return next;
};
