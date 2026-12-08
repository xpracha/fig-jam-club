// Slot sign-ups of performers (SIGN-1 … SIGN-3).
import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";

import type { SlotPerson } from "@/components/slot/slot-state";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import type { Tx } from "@/server/db/helpers";
import { jamSession, performerSignup } from "@/server/db/schema";

import { toSessionDetail } from "../lib/rows";
import type { SlotRow } from "../lib/rows";
import { joinQueue, leaveQueue, signOut, signUp } from "../lib/sign-ups";
import type { SignUpResult } from "../lib/sign-ups";
import type { SlotChange, SlotChangeInput } from "../schemas";
import type { SetlistSlot } from "../types";
import { withSetlist } from "./constants";
import { listsAsListener } from "./listeners";
import { hiddenDrafts } from "./shared";

// toSlotPerson — the user as shown in a slot
const toSlotPerson = (user: CurrentUser): SlotPerson => {
  const [name = user.name, ...rest] = user.name.split(" ");
  return { id: user.id, name, surname: rest.join(" ") };
};

// saveSlot — stores a slot's players and queue as its sign-ups: one queue,
// players first. Who plays follows from the position and the capacity.
const saveSlot = async (
  tx: Tx,
  row: SlotRow,
  { players, queue }: SetlistSlot
) => {
  const signups = [...players, ...queue].map(({ id }, position) => ({
    userId: id,
    position,
  }));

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
        set: { position: sql`excluded.position` },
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

    // A member is a listener or a performer at a session, not both (rule 6).
    const joins = kind === "signUp" || kind === "joinQueue";
    if (joins && (await listsAsListener(tx, sessionId, user.id))) {
      return { ok: false, reason: "listener" };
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
      ?.slots.find((stored) => stored.category.name === ref.instrument);
    const changed = session.setlist
      .find((item) => item.id === ref.itemId)
      ?.slots.find((candidate) => candidate.instrument === ref.instrument);
    if (result.ok && slotRow && changed) {
      await saveSlot(tx, slotRow, changed);
    }
    return result;
  });
