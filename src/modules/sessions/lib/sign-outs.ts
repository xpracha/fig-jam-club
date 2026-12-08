// Who a save of the session editor would sign out (JAM-8, LIST-2). The rules
// follow the save on the server (save-session.ts).
import { toSetlistSong } from "../schemas";
import type { SessionFormInput } from "../schemas";
import type { EditableSession, SetlistEntry } from "../types";
import { isOnSetlist } from "./setlist";

export interface SignOuts {
  players: number;
  listeners: number;
}

type SavedSession = Pick<
  EditableSession,
  "listenerCapacity" | "listenerCount" | "setlist"
>;

// keptItem — the form's setlist item for a saved song, if it stays; a song
// removed and picked again is the same song
const keptItem = (entry: SetlistEntry, next: SessionFormInput) =>
  next.setlist.find((item) =>
    isOnSetlist([{ ...entry, songId: entry.id }], toSetlistSong(item))
  );

// releasedBy — sign-ups a lowered capacity frees: those past the new capacity
// that had a place; the waitlist past the old capacity stays
const releasedBy = (signedUp: number, from: number, to: number) =>
  Math.max(0, Math.min(signedUp, from) - to);

/**
 * How many players and listeners saving `next` over `saved` signs out: every
 * player of a removed song or slot, those over a lowered slot capacity, and
 * listeners over a lowered listener capacity.
 */
export const countSignOuts = (
  saved: SavedSession,
  next: SessionFormInput
): SignOuts => {
  let players = 0;
  for (const entry of saved.setlist) {
    const item = keptItem(entry, next);
    for (const slot of entry.slots) {
      const signedUp = slot.signedUp ?? 0;
      const wanted = item?.slots.find((s) => s.categoryId === slot.categoryId);
      players += wanted
        ? releasedBy(signedUp, slot.capacity, wanted.capacity)
        : signedUp;
    }
  }
  return {
    players,
    listeners: releasedBy(
      saved.listenerCount,
      saved.listenerCapacity,
      next.listenerCapacity
    ),
  };
};

// people — "2 players", "1 listener"
const people = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

/** "2 players and 1 listener", or null when nobody is signed out. */
export const formatSignOuts = ({ players, listeners }: SignOuts) => {
  const parts = [
    players > 0 ? people(players, "player") : null,
    listeners > 0 ? people(listeners, "listener") : null,
  ].filter((part) => part !== null);
  return parts.length === 0 ? null : parts.join(" and ");
};
