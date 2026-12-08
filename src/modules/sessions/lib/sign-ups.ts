import type { SlotPerson } from "@/components/slot/slot-state";

import type { SessionDetail, SetlistSlot } from "../types";

export interface SlotRef {
  itemId: string;
  instrument: string;
}

export type SignUpResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "closed"
        | "notFound"
        | "full"
        | "notFull"
        | "alreadyIn"
        | "otherInstrument"
        | "notPlaying"
        | "notQueued"
        | "listener";
    };

type Failure = Extract<SignUpResult, { ok: false }>;

// openSlot — the slot of a setlist item, while the session takes sign-ups
const openSlot = (
  session: SessionDetail,
  { itemId, instrument }: SlotRef
): SetlistSlot | Failure => {
  if (session.status !== "SIGNUPS_OPEN") {
    return { ok: false, reason: "closed" };
  }
  const slot = session.setlist
    .find((item) => item.id === itemId)
    ?.slots.find((candidate) => candidate.instrument === instrument);
  return slot ?? { ok: false, reason: "notFound" };
};

// isInSlot — whether the person plays or waits in the slot
const isInSlot = (slot: SetlistSlot, personId: string): boolean =>
  [...slot.players, ...slot.queue].some((p) => p.id === personId);

// isOnOtherInstrument — whether the person plays or waits on another instrument of the same song
const isOnOtherInstrument = (
  session: SessionDetail,
  { itemId, instrument }: SlotRef,
  personId: string
): boolean =>
  session.setlist
    .find((item) => item.id === itemId)
    ?.slots.some(
      (slot) => slot.instrument !== instrument && isInSlot(slot, personId)
    ) ?? false;

// signUp — takes a free place in a slot (SIGN-1)
export const signUp = (
  session: SessionDetail,
  ref: SlotRef,
  person: SlotPerson
): SignUpResult => {
  const slot = openSlot(session, ref);
  if ("ok" in slot) {
    return slot;
  }
  if (slot.players.length >= slot.capacity) {
    return { ok: false, reason: "full" };
  }
  if (isInSlot(slot, person.id)) {
    return { ok: false, reason: "alreadyIn" };
  }
  if (isOnOtherInstrument(session, ref, person.id)) {
    return { ok: false, reason: "otherInstrument" };
  }
  slot.players = [...slot.players, person];
  return { ok: true };
};

// signOut — gives up a place; the first substitute takes it (SIGN-3)
export const signOut = (
  session: SessionDetail,
  ref: SlotRef,
  personId: string
): SignUpResult => {
  const slot = openSlot(session, ref);
  if ("ok" in slot) {
    return slot;
  }
  if (!slot.players.some((p) => p.id === personId)) {
    return { ok: false, reason: "notPlaying" };
  }

  const [next, ...rest] = slot.queue;
  const players = slot.players.filter((p) => p.id !== personId);
  slot.players = next ? [...players, next] : players;
  slot.queue = next ? rest : slot.queue;
  return { ok: true };
};

// joinQueue — puts the person at the end of a full slot's substitute queue (SIGN-2)
export const joinQueue = (
  session: SessionDetail,
  ref: SlotRef,
  person: SlotPerson
): SignUpResult => {
  const slot = openSlot(session, ref);
  if ("ok" in slot) {
    return slot;
  }
  if (slot.players.length < slot.capacity) {
    return { ok: false, reason: "notFull" };
  }
  if (isInSlot(slot, person.id)) {
    return { ok: false, reason: "alreadyIn" };
  }
  if (isOnOtherInstrument(session, ref, person.id)) {
    return { ok: false, reason: "otherInstrument" };
  }

  slot.queue = [...slot.queue, person];
  return { ok: true };
};

// leaveQueue — takes the person out of a slot's substitute queue
export const leaveQueue = (
  session: SessionDetail,
  ref: SlotRef,
  personId: string
): SignUpResult => {
  const slot = openSlot(session, ref);
  if ("ok" in slot) {
    return slot;
  }
  if (!slot.queue.some((p) => p.id === personId)) {
    return { ok: false, reason: "notQueued" };
  }

  slot.queue = slot.queue.filter((p) => p.id !== personId);
  return { ok: true };
};
