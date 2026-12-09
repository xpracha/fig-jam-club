import { getSlotState, getViewerStatus } from "@/components/slot/slot-state";
import type { SlotState } from "@/components/slot/slot-state";

import { MAX_LISTED_INSTRUMENTS } from "../constants";
import type { SessionDetail, SetlistItem, SetlistSlot } from "../types";

// getSetlistSlotState — visual state of a setlist slot for the viewer
export const getSetlistSlotState = (slot: SetlistSlot): SlotState =>
  getSlotState({
    filled: slot.players.length,
    capacity: slot.capacity,
    viewerStatus: getViewerStatus(slot.players, slot.queue),
  });

// countFreePlaces — places still open in a slot
const countFreePlaces = (slot: SetlistSlot): number =>
  Math.max(0, slot.capacity - slot.players.length);

// hasFreePlace — whether a slot still takes players
export const hasFreePlace = (slot: SetlistSlot): boolean =>
  countFreePlaces(slot) > 0;

// isViewerSlot — whether the viewer plays in a slot
export const isViewerSlot = (slot: SetlistSlot): boolean =>
  getSetlistSlotState(slot) === "mine";

// isViewerSpot — whether the viewer plays or waits in a slot
export const isViewerSpot = (slot: SetlistSlot): boolean => {
  const state = getSetlistSlotState(slot);
  return state === "mine" || state === "queued";
};

// filterSlots — setlist items narrowed to matching slots, sorted by position
export const filterSlots = (
  setlist: SetlistItem[],
  predicate: (slot: SetlistSlot) => boolean
): SetlistItem[] =>
  setlist
    .map((item) => ({ ...item, slots: item.slots.filter(predicate) }))
    .filter((item) => item.slots.length > 0)
    .toSorted((a, b) => a.position - b.position);

// countPlaces — total and free places across setlist items
export const countPlaces = (
  setlist: SetlistItem[]
): { total: number; free: number } => {
  const slots = setlist.flatMap((item) => item.slots);
  return {
    total: slots.reduce((sum, slot) => sum + slot.capacity, 0),
    free: slots.reduce((sum, slot) => sum + countFreePlaces(slot), 0),
  };
};

// formatStillNeeded — "Drums on #2 · Guitar, Keys on #3 · 4 slots on #4"
export const formatStillNeeded = (freeItems: SetlistItem[]): string =>
  freeItems
    .map(({ position, slots }) => {
      const what =
        slots.length > MAX_LISTED_INSTRUMENTS
          ? `${slots.length} slots`
          : slots.map((slot) => slot.instrument).join(", ");
      return `${what} on #${position}`;
    })
    .join(" · ");

// markViewer — session with the viewer flagged among players and queues
export const markViewer = (
  session: SessionDetail,
  viewerId: string | undefined
): SessionDetail => ({
  ...session,
  setlist: session.setlist.map((item) => ({
    ...item,
    slots: item.slots.map((slot) => ({
      ...slot,
      players: slot.players.map((p) => ({ ...p, isViewer: p.id === viewerId })),
      queue: slot.queue.map((p) => ({ ...p, isViewer: p.id === viewerId })),
    })),
  })),
});
