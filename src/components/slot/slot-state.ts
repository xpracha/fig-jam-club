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

/** The main button of each slot state, shared by SlotCard and SlotChip. */
export const SLOT_ACTIONS: Record<
  SlotState,
  { label: string; variant: "cta" | "outline" | "destructive" }
> = {
  open: { label: "Sign up", variant: "cta" },
  full: { label: "Join queue", variant: "outline" },
  mine: { label: "Sign out", variant: "destructive" },
  queued: { label: "Leave queue", variant: "outline" },
};

/** "Lucie P." — first name and surname initial. */
export const formatShortName = ({ name, surname }: SlotPerson): string =>
  surname ? `${name} ${surname.at(0)}.` : name;

/** "You're next", "2 ahead of you", "3 in queue", "Nobody in the queue yet" */
export const formatQueueStatus = (
  queueLength: number,
  viewerPosition: number
): string => {
  if (viewerPosition === 1) {
    return "You're next";
  }
  if (viewerPosition > 1) {
    return `${viewerPosition - 1} ahead of you`;
  }
  return queueLength > 0
    ? `${queueLength} in queue`
    : "Nobody in the queue yet";
};

/** "Nobody signed up yet", "2 places free", or the queue status once every place is taken */
export const formatSlotStatus = (input: {
  filled: number;
  capacity: number;
  queueLength: number;
  viewerQueuePosition: number;
}): string => {
  const free = input.capacity - input.filled;
  if (input.filled === 0) {
    return "Nobody signed up yet";
  }
  if (free > 0) {
    return `${free} ${free === 1 ? "place" : "places"} free`;
  }
  return formatQueueStatus(input.queueLength, input.viewerQueuePosition);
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
