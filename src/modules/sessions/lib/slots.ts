import type { SetlistItem, Slot, SlotState } from "../types";

const MAX_LISTED_INSTRUMENTS = 2;

// getSlotState — whether a slot is free, the current user's, or someone else's
export const getSlotState = (
  slot: Slot,
  currentUserId: string | null
): SlotState => {
  if (slot.performer === null) {
    return "none";
  }
  return slot.performer.id === currentUserId ? "mine" : "other";
};

// filterSlotsByState — setlist items narrowed to slots in the given state
export const filterSlotsByState = (
  setlist: SetlistItem[],
  state: SlotState,
  currentUserId: string | null
): SetlistItem[] =>
  setlist
    .map((item) => ({
      ...item,
      slots: item.slots.filter(
        (slot) => getSlotState(slot, currentUserId) === state
      ),
    }))
    .filter((item) => item.slots.length > 0)
    .toSorted((a, b) => a.position - b.position);

// countSlots — number of slots across setlist items
export const countSlots = (setlist: SetlistItem[]): number =>
  setlist.reduce((sum, item) => sum + item.slots.length, 0);

// formatStillNeeded — "Drums on #2 · Guitar, Keys on #3 · 4 slots on #4"
export const formatStillNeeded = (freeItems: SetlistItem[]): string =>
  freeItems
    .map(({ position, slots }) => {
      const what =
        slots.length > MAX_LISTED_INSTRUMENTS
          ? `${slots.length} slots`
          : slots.map((slot) => slot.instrument.name).join(", ");
      return `${what} on #${position}`;
    })
    .join(" · ");
