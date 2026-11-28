/** A person shown in a slot (signed up or queued). */
export interface SlotPerson {
  id: string;
  name: string;
  surname: string;
  /** True when this person is the logged-in viewer. */
  isViewer?: boolean;
}

/** One song × instrument slot: who plays and how many places it has. */
export interface Slot {
  instrument: string;
  capacity: number;
  players: SlotPerson[];
}

/** How the logged-in viewer relates to the slot. */
export type ViewerSlotStatus = "none" | "playing" | "queued";

/** Visual state of a song × instrument slot. */
export type SlotState = "open" | "full" | "mine" | "queued";

/**
 * Derives the visual state from data, so every slot component
 * (SlotCard, SlotChip, …) agrees on what "full" or "mine" means.
 */
export const getSlotState = (input: {
  filled: number;
  capacity: number;
  viewerStatus: ViewerSlotStatus;
}): SlotState => {
  if (input.viewerStatus === "playing") {
    return "mine";
  }
  if (input.viewerStatus === "queued") {
    return "queued";
  }
  return input.filled >= input.capacity ? "full" : "open";
};

/** "1/1 · full", "0/2 · open" */
export const formatSlotCapacity = (filled: number, capacity: number): string =>
  `${filled}/${capacity} · ${filled >= capacity ? "full" : "open"}`;

/** Where the viewer is in this slot, derived from the people lists. */
export const getViewerStatus = (
  players: SlotPerson[],
  queue: SlotPerson[]
): ViewerSlotStatus => {
  if (players.some((p) => p.isViewer)) {
    return "playing";
  }
  if (queue.some((p) => p.isViewer)) {
    return "queued";
  }
  return "none";
};
